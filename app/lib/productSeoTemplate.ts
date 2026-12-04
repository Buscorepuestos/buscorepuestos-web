import type { ProductMongoInterface } from '../redux/interfaces/product.interface'
import { getProductCondition } from './productPresentation'

export interface ProductSeoPresentation {
	h1: string
	title: string
	description: string
	canonical: string
	indexable: boolean
	piece: string
	vehicle: string
	period: string
	reference: string
	condition: string
	position: string
}

function clean(value: unknown): string {
	if (typeof value !== 'string' && typeof value !== 'number') return ''
	const normalized = String(value).trim()
	return normalized && !['-', '—', 'n/a', 'na'].includes(normalized.toLocaleLowerCase('es')) ? normalized : ''
}

function normalizeForComparison(value: string): string {
	return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').replace(/[^a-z0-9]+/g, ' ').trim()
}

function formatHeadingSegment(value: string): string {
	return value.split(/(\s+)/).map(token => {
		if (!token.trim() || /^[^a-záéíóúñ]+$/i.test(token)) return token
		if (token.length <= 3 && token === token.toLocaleUpperCase('es')) return token
		return token.charAt(0).toLocaleUpperCase('es') + token.slice(1).toLocaleLowerCase('es')
	}).join('')
}

function uniqueSegments(values: string[]): string[] {
	const result: string[] = []
	for (const value of values) {
		const candidate = clean(value)
		const normalized = normalizeForComparison(candidate)
		if (!candidate || !normalized || result.some(existing => normalizeForComparison(existing).includes(normalized))) continue
		result.push(candidate)
	}
	return result
}

function getYearRange(product: ProductMongoInterface): string {
	const validYear = (value: unknown) => {
		const year = clean(value)
		const numericYear = Number(year)
		return Number.isInteger(numericYear) && numericYear >= 1900 && numericYear <= 2099 ? String(numericYear) : ''
	}
	const start = validYear(product.startYear)
	const end = validYear(product.endYear)
	if (start && end && start !== end) return `${start}–${end}`
	return start || end || validYear(product.year)
}

function getPosition(product: ProductMongoInterface): string {
	const source = `${clean(product.subcategory)} ${clean(product.title)}`
	const matches = source.match(/\b(delanter[oa]|traser[oa]|derech[oa]|izquierd[oa]|central|interior|exterior|superior|inferior)\b/gi) || []
	return Array.from(new Set(matches.map(value => value.toLocaleLowerCase('es')))).join(' ')
}

function getCondition(product: ProductMongoInterface): string {
	const explicit = clean(product.condition)
	return explicit || (typeof product.isNewProduct === 'boolean' ? getProductCondition(product.isNewProduct) : '')
}

function getReference(product: ProductMongoInterface): string {
	return clean(product.mainReference) || clean(product.buscorepuestosReference) || clean(product.distributorReference)
}

function getPublicIdentifier(product: ProductMongoInterface): { value: string; label: string } {
	const reference = getReference(product)
	return reference ? { value: reference, label: 'Ref.' } : { value: clean(product.sku), label: 'SKU' }
}

function formatPrice(product: ProductMongoInterface): string {
	const price = Number(product.buscorepuestosPrice)
	if (!Number.isFinite(price) || price <= 0) return ''
	return `${price.toFixed(2)}€`
}

function truncateAtWord(value: string, maxLength: number): string {
	if (value.length <= maxLength) return value
	const truncated = value.slice(0, maxLength - 1)
	const lastSpace = truncated.lastIndexOf(' ')
	return `${truncated.slice(0, lastSpace > 0 ? lastSpace : truncated.length).trimEnd()}…`
}

function buildSeoTitle(segments: string[], identifier: string, identifierLabel: string): string {
	const siteSuffix = ' | Buscorepuestos'
	const prefixSegments = segments.map(segment => {
		if (identifier.length < 3) return segment
		const index = segment.toLocaleLowerCase('es').indexOf(identifier.toLocaleLowerCase('es'))
		if (index < 0) return segment
		return `${segment.slice(0, index)} ${segment.slice(index + identifier.length)}`.replace(/[|·,:-]+/g, ' ').replace(/\s+/g, ' ').trim()
	}).filter(Boolean)
	const identifierSuffix = identifier ? ` · ${identifierLabel} ${identifier}` : ''
	const fixedSuffix = `${identifierSuffix}${siteSuffix}`
	const titleLimit = 75
	const titleSegments = [...prefixSegments]
	while (titleSegments.length > 1 && `${titleSegments.join(' · ')}${fixedSuffix}`.length > titleLimit) {
		titleSegments.pop()
	}
	const maxPrefixLength = Math.max(12, titleLimit - fixedSuffix.length)
	const prefix = truncateAtWord(titleSegments.join(' · ') || 'Repuesto', maxPrefixLength)
	return `${prefix}${fixedSuffix}`
}

export function isProductSeoIndexable(product: ProductMongoInterface): boolean {
	if (product.isPublished === false) return false
	const hasName = clean(product.title).length >= 4
	const hasDifferentiator = Boolean(getReference(product) || clean(product.sku) || (clean(product.subcategory) && clean(product.articleModel)))
	return Boolean(clean(product._id) && hasName && hasDifferentiator)
}

export function buildProductSeoPresentation(product: ProductMongoInterface, canonical: string): ProductSeoPresentation {
	const piece = clean(product.subcategory) || clean(product.title) || clean(product.productName)
	const vehicle = uniqueSegments([clean(product.brand), clean(product.articleModel)]).join(' ')
	const yearRange = getYearRange(product)
	const generation = clean(product.version)
	const position = getPosition(product)
	const reference = getReference(product)
	const descriptiveSegments = uniqueSegments([piece, vehicle, generation, yearRange, position])
	const identifier = getPublicIdentifier(product)
	const headingSegments = uniqueSegments([piece, position, vehicle])
	const h1 = headingSegments.map(formatHeadingSegment).join(' ') || formatHeadingSegment(clean(product.title)) || 'Repuesto'
	const title = buildSeoTitle(descriptiveSegments, identifier.value, identifier.label)
	const condition = getCondition(product)
	const price = formatPrice(product)
	const province = clean(product.distributorProvince)
	let description = truncateAtWord(piece || 'Repuesto', 48)
	const appendDescription = (part: string) => {
		if (part && `${description}${part}`.length <= 158) description += part
	}
	if (vehicle) appendDescription(` compatible con ${truncateAtWord(vehicle, 38)}`)
	if (generation) appendDescription(`, versión ${truncateAtWord(generation, 30)}`)
	if (yearRange) appendDescription(`, año ${yearRange}`)
	if (position) appendDescription(`, posición ${position}`)
	if (identifier.value) appendDescription(`. ${identifier.label} ${identifier.value}`)
	if (condition) appendDescription(`. Estado: ${condition}`)
	if (typeof product.stock === 'boolean') appendDescription(product.stock ? '. Disponible' : '. No disponible')
	if (province) appendDescription(`. Ubicación: ${province}`)
	if (price) appendDescription(`. Precio: ${price}, envío e IVA incluidos`)
	appendDescription('. Envío indicado: 24/72 h. Garantía: 2 años')
	description = truncateAtWord(description, 160)
	if (!/[.!?…]$/.test(description)) description += '.'

	return {
		h1,
		title,
		description,
		canonical,
		indexable: isProductSeoIndexable(product),
		piece,
		vehicle,
		period: uniqueSegments([generation, yearRange]).join(' · '),
		reference,
		condition,
		position,
	}
}

export interface ProductFaq {
	question: string
	answer: string
	shippingContact?: boolean
	warrantyDetails?: boolean
}

export function buildProductFaqs(product: ProductMongoInterface): ProductFaq[] {
	const entries: ProductFaq[] = []
	const brand = clean(product.brand)
	const model = clean(product.articleModel)
	const generation = clean(product.version)
	const yearRange = getYearRange(product)
	const condition = getCondition(product)
	const province = clean(product.distributorProvince)
	const identifier = getPublicIdentifier(product)
	const vehicle = uniqueSegments([brand, model, generation, yearRange]).join(' ')

	if (vehicle) entries.push({ question: '¿Con qué vehículo es compatible?', answer: `La ficha indica compatibilidad con ${vehicle}.` })
	if (condition) entries.push({ question: '¿Qué estado tiene la pieza?', answer: `El estado indicado para esta pieza es: ${condition}.` })
	if (province) entries.push({ question: '¿Dónde está disponible?', answer: `La ubicación registrada para el distribuidor de esta pieza es ${province}${typeof product.stock === 'boolean' ? `. Disponibilidad indicada: ${product.stock ? 'disponible' : 'no disponible'}` : ''}.` })
	if (identifier.value) entries.push({ question: '¿Qué referencia tiene esta pieza?', answer: `La ficha indica ${identifier.label} ${identifier.value}.` })
	if (vehicle || condition || province || identifier.value) {
		entries.push({
			question: '¿Cuánto tarda el envío y qué garantía tiene?',
			answer: 'El tiempo de envío puede variar según el destino y las características de la pieza.',
			shippingContact: true,
			warrantyDetails: true,
		})
	}
	return entries
}

export function getProductSeoFacts(product: ProductMongoInterface) {
	return {
		category: clean(product.category),
		piece: clean(product.subcategory) || clean(product.title) || clean(product.productName),
		position: getPosition(product),
		brand: clean(product.brand),
		model: clean(product.articleModel),
		version: clean(product.version),
		year: getYearRange(product),
		engine: clean(product.engine),
		engineCode: clean(product.engineCode),
		reference: getReference(product),
		equivalentReferences: Array.isArray(product.references)
			? Array.from(new Set(product.references.map(value => {
				if (typeof value === 'string' || typeof value === 'number') return clean(value)
				if (value && typeof value === 'object') return clean(value.reference || value.value || value.code)
				return ''
			}).filter(value => value && value !== clean(product.mainReference) && value !== clean(product.distributorReference) && value !== clean(product.buscorepuestosReference))))
			: [],
		condition: getCondition(product),
		province: clean(product.distributorProvince),
		observations: clean(product.observations),
		price: formatPrice(product),
		oemReference: clean(product.mainReference),
		buscorepuestosReference: clean(product.buscorepuestosReference),
		distributorReference: clean(product.distributorReference),
		sku: clean(product.sku),
	}
}
