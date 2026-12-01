import type { ProductMongoInterface } from '../redux/interfaces/product.interface'
import { categories } from '../core/components/filters/categories'

export interface ProductSeoLink {
	label: string
	href: string
	actionLabel?: string
}

const searchUrl = (filters: Record<string, string> = {}) => {
	const params = new URLSearchParams(filters)
	return `/tienda?${params.toString()}`
}

function getPublicCategorySlug(category: string): string {
	if (category.startsWith('CARROCERÍA ')) return 'carroceria'
	if (category === 'MOTOR / ADMISIÓN / ESCAPE') return 'motor'
	if (category === 'INTERIOR') return 'interior-habitaculo'
	if (category === 'DIRECCIÓN / TRANSMISIÓN') return 'suspension-ejes-direccion'
	return toSlug(category)
}

export function getProductSeoLinks(product: ProductMongoInterface): ProductSeoLink[] {
	const links: ProductSeoLink[] = []
	const category = product.category?.trim()
	const subcategory = product.subcategory?.trim()
	const brand = product.brand?.trim()
	const model = product.articleModel?.trim()

	const canonicalCategory = Object.keys(categories).find(item => item.toLowerCase() === category?.toLowerCase())
	const categorySlug = canonicalCategory ? getPublicCategorySlug(canonicalCategory) : ''
	const categoryUrl = canonicalCategory ? `/categoria/${categorySlug}` : `/tienda/${encodeURIComponent(category || product.title)}`
	if (category) links.push({ label: category, href: categoryUrl, actionLabel: canonicalCategory ? `Ver categoría: ${canonicalCategory}` : `Buscar ${category}` })
	if (subcategory) {
		const subcategorySlug = toSlug(subcategory)
		const knownSubcategory = canonicalCategory && categories[canonicalCategory as keyof typeof categories]?.some(item => toSlug(item) === subcategorySlug)
		links.push({
			label: subcategory,
			href: knownSubcategory ? `/categoria/${categorySlug}/${subcategorySlug}` : `/tienda?q=${encodeURIComponent(subcategory)}`,
			actionLabel: knownSubcategory ? `Ver subcategoría: ${subcategory}` : `Buscar: ${subcategory}`,
		})
	}
	if (brand && !['-', '—'].includes(brand)) links.push({ label: brand, href: `/tienda/${encodeURIComponent(brand)}`, actionLabel: `Buscar ${brand}` })
	if (model && !['-', '—'].includes(model)) links.push({ label: model, href: `/tienda/${encodeURIComponent(model)}`, actionLabel: `Buscar ${model}` })
	return links.filter(link => !['-', '—'].includes(link.label.trim()))
}

export function getEquivalentReferences(product: ProductMongoInterface): string[] {
	const values = Array.isArray(product.references) ? product.references : []
	return Array.from(new Set(values.map(value => {
		if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
		if (value && typeof value === 'object') {
			const reference = value.reference || value.value || value.code
			return typeof reference === 'string' || typeof reference === 'number' ? String(reference).trim() : ''
		}
		return ''
	}).filter(value => value && value !== product.mainReference && value !== product.distributorReference)))
}

export function toSlug(value: string): string {
	return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
