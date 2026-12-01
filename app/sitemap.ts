import type { MetadataRoute } from 'next'
import axios from 'axios'
import { environment } from './environment/environment'
import { ProductMongoInterface } from './redux/interfaces/product.interface'
import { categories } from './core/components/filters/categories'
import { toSlug } from './lib/productSeo'
import { isProductSeoIndexable } from './lib/productSeoTemplate'

const SITEMAP_PAGE_SIZE = 500
const MAX_SITEMAP_PAGES = 200

interface ProductsResponse {
	data?: ProductMongoInterface[]
	totalPages?: number
	currentPage?: number
}

async function fetchProductPage(page: number): Promise<ProductsResponse> {
	const response = await axios.get<ProductsResponse>(
		`${environment.api.url}/products/store`,
		{ params: { size: SITEMAP_PAGE_SIZE, page, sort: 'created', order: 'desc' }, timeout: 15000 }
	)
	return response.data
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	try {
		const firstPage = await fetchProductPage(1)
		const products = firstPage.data || []
		const pageCount = firstPage.totalPages || 1
		if (firstPage.currentPage !== undefined && firstPage.currentPage !== 1) {
			throw new Error('Unexpected currentPage in product listing response')
		}
		if (pageCount > MAX_SITEMAP_PAGES) {
			throw new Error(`Product catalog exceeds the ${MAX_SITEMAP_PAGES}-page sitemap limit`)
		}

		if (pageCount > 1) {
			const remainingPages = await Promise.all(
				Array.from({ length: pageCount - 1 }, (_, index) => fetchProductPage(index + 2))
			)
			for (const [index, page] of remainingPages.entries()) {
				if (page.currentPage !== undefined && page.currentPage !== index + 2) {
					throw new Error(`Unexpected currentPage in product listing response for page ${index + 2}`)
				}
				products.push(...(page.data || []))
			}
		}

		const uniqueProducts = new Map<string, ProductMongoInterface>()
		for (const product of products) {
			if (product?._id) uniqueProducts.set(product._id, product)
		}

		return [
			{ url: environment.base_url, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
			...Object.keys(categories).map(category => ({
				url: `${environment.base_url}/categoria/${toSlug(category)}`,
				changeFrequency: 'weekly' as const,
				priority: 0.8,
			})),
			{ url: `${environment.base_url}/categoria/${toSlug('CARROCERÍA')}`, changeFrequency: 'weekly', priority: 0.8 },
			...Object.entries(categories).flatMap(([category, subcategories]) => subcategories.map(subcategory => ({
				url: `${environment.base_url}/categoria/${toSlug(category)}/${toSlug(subcategory)}`,
				changeFrequency: 'weekly' as const,
				priority: 0.6,
			}))),
			...Array.from(uniqueProducts.values()).filter(isProductSeoIndexable).map(product => ({
				url: `${environment.base_url}/producto/${encodeURIComponent(product._id)}`,
				lastModified: product.updatedAt || product.createdAt || new Date(),
				changeFrequency: 'weekly' as const,
				priority: 0.7,
			})),
		]
	} catch (error) {
		console.error('Unable to generate product sitemap:', error)
		return [{ url: environment.base_url, changeFrequency: 'daily', priority: 1 }]
	}
}

export const revalidate = 300
