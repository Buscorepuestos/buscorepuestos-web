import type { ProductMongoInterface } from '../redux/interfaces/product.interface'
import type { ProductSeoLink } from './productSeo'

type StructuredValue = string | number | boolean

function hasValue(value: unknown): value is StructuredValue {
	return (typeof value === 'string' && value.trim() !== '' && !['-', '—'].includes(value.trim()))
		|| (typeof value === 'number' && Number.isFinite(value))
		|| typeof value === 'boolean'
}

function productCondition(product: ProductMongoInterface): string | undefined {
	const condition = product.condition?.trim().toLocaleLowerCase('es')
	if (condition) {
		if (condition.includes('nuevo')) return 'https://schema.org/NewCondition'
		if (condition.includes('reacondicion')) return 'https://schema.org/RefurbishedCondition'
		if (condition.includes('segunda') || condition.includes('usado')) return 'https://schema.org/UsedCondition'
		return undefined
	}
	if (typeof product.isNewProduct === 'boolean') {
		return product.isNewProduct ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition'
	}
	return undefined
}

export function createProductStructuredData(
	product: ProductMongoInterface,
	canonicalUrl: string,
	breadcrumbLinks: ProductSeoLink[],
	equivalentReferences: string[],
) {
	const additionalProperty: Array<{ '@type': 'PropertyValue'; name: string; value: StructuredValue }> = []
	const addProperty = (name: string, value: unknown) => {
		if (hasValue(value)) additionalProperty.push({ '@type': 'PropertyValue', name, value })
	}

	addProperty('Versión del vehículo', product.version)
	addProperty('Marca del vehículo compatible', product.brand)
	addProperty('Modelo del vehículo compatible', product.articleModel)
	addProperty('Año', product.year)
	addProperty('Motor', product.engine)
	addProperty('Código del motor', product.engineCode)
	addProperty('Referencia principal OEM', product.mainReference)
	if (equivalentReferences.length > 0) addProperty('Referencias equivalentes', equivalentReferences.join(', '))
	addProperty('Observaciones', product.observations)

	const price = Number(product.buscorepuestosPrice)
	const hasPrice = Number.isFinite(price) && price >= 0
	const availability = typeof product.stock === 'boolean'
		? `https://schema.org/${product.stock ? 'InStock' : 'OutOfStock'}`
		: undefined
	const itemCondition = productCondition(product)
	const images = Array.isArray(product.images)
		? product.images.filter((image): image is string => typeof image === 'string' && image.trim() !== '')
			.map(image => new URL(image, canonicalUrl).toString())
		: []

	const offer: Record<string, unknown> = {
		'@type': 'Offer',
		url: canonicalUrl,
		priceCurrency: 'EUR',
	}
	if (hasPrice) offer.price = price
	if (availability) offer.availability = availability
	if (itemCondition) offer.itemCondition = itemCondition
	if (product.shipmentPrice === 0) {
		offer.shippingDetails = {
			'@type': 'OfferShippingDetails',
			shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'EUR' },
		}
	}

	const breadcrumbItems = [
		{ name: 'Inicio', item: new URL('/', canonicalUrl).toString() },
		...breadcrumbLinks.map(link => ({ name: link.label, item: new URL(link.href, canonicalUrl).toString() })),
		{ name: product.title, item: canonicalUrl },
	]

	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Product',
				'@id': `${canonicalUrl}#product`,
				url: canonicalUrl,
				name: product.title,
				...(product.observations ? { description: product.observations } : {}),
				...(images.length > 0 ? { image: images } : {}),
				...(hasValue(product.sku) ? { sku: String(product.sku).trim() } : {}),
				...(hasValue(product.mainReference) ? { mpn: String(product.mainReference).trim() } : {}),
				...(itemCondition ? { additionalProperty: [...additionalProperty, { '@type': 'PropertyValue', name: 'Estado de la pieza', value: product.condition?.trim() || (product.isNewProduct ? 'Nuevo' : 'Segunda mano') }] } : additionalProperty.length ? { additionalProperty } : {}),
				offers: offer,
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: breadcrumbItems.map((item, index) => ({
					'@type': 'ListItem',
					position: index + 1,
					name: item.name,
					item: item.item,
				})),
			},
		],
	}
}

export function serializeStructuredData(value: unknown): string {
	return JSON.stringify(value).replace(/</g, '\\u003c')
}
