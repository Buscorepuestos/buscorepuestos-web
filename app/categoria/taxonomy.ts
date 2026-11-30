import { categories } from '../core/components/filters/categories'
import { environment } from '../environment/environment'
import { toSlug } from '../lib/productSeo'

export interface PublicTaxonomySubcategory {
	name: string
	slug: string
	active: boolean
}

export interface PublicTaxonomyCategory {
	name: string
	slug: string
	active: boolean
	subcategories: PublicTaxonomySubcategory[]
}

export const menuCategoryAliases: Record<string, string[]> = {
	'CARROCERÍA': ['CARROCERÍA TRASERA', 'CARROCERÍA FRONTAL', 'CARROCERÍA LATERALES'],
}

const canonicalSlugs: Record<string, string> = {
	'ACCESORIOS': 'accesorios',
	'ALUMBRADO': 'alumbrado',
	'CAMBIO / EMBRAGUE': 'cambio-embrague',
	'CARROCERÍA': 'carroceria',
	'CARROCERÍA TRASERA': 'carroceria',
	'CARROCERÍA FRONTAL': 'carroceria',
	'CARROCERÍA LATERALES': 'carroceria',
	'CLIMATIZACIÓN': 'climatizacion',
	'ELECTRICIDAD': 'electricidad',
	'MOTOR / ADMISIÓN / ESCAPE': 'motor',
	'INTERIOR': 'interior-habitaculo',
	'SUSPENSIÓN / FRENOS': 'suspension-frenos',
	'DIRECCIÓN / TRANSMISIÓN': 'suspension-ejes-direccion',
}

export const availableCategoryPages = Array.from(new Set([...Object.keys(categories), ...Object.keys(menuCategoryAliases)]))

export function categorySlug(category: string): string {
	return canonicalSlugs[category] || toSlug(category)
}

export function resolveCategory(slug: string): string | undefined {
	const decodedSlug = decodeURIComponent(slug).toLocaleLowerCase('es')
	return Object.keys(menuCategoryAliases).find(category => categorySlug(category) === decodedSlug)
		|| availableCategoryPages.find(category => categorySlug(category) === decodedSlug || toSlug(category) === decodedSlug)
}

export function getSubcategoryEntries(category: string): Array<{ name: string; sourceCategory: string }> {
	const sourceCategories = menuCategoryAliases[category] || [category]
	return sourceCategories.flatMap(sourceCategory =>
		(categories[sourceCategory as keyof typeof categories] || []).map(name => ({ name, sourceCategory }))
	)
}

export async function loadPublicCategory(slug: string): Promise<PublicTaxonomyCategory | null> {
	try {
		const response = await fetch(`${environment.api.url}/products/categories`, { next: { revalidate: 300 } })
		if (!response.ok) return null
		const body = await response.json()
		if (!Array.isArray(body?.data)) return null
		const category = body.data.find((item: PublicTaxonomyCategory) => item.slug === slug && item.active)
		return category || null
	} catch {
		return null
	}
}
