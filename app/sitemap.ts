import type { MetadataRoute } from 'next'
import axios from 'axios'
import { environment } from './environment/environment'
import { ProductMongoInterface } from './redux/interfaces/product.interface'
import { availableCategoryPages, categorySlug, getSubcategoryEntries, MINIMUM_INDEXABLE_CATEGORY_PRODUCTS } from './categoria/taxonomy'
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
		const categoryCounts = new Map<string, number>()
		const subcategoryCounts = new Map<string, number>()
		for (const product of uniqueProducts.values()) {
			if (product.isPublished === false || !product.title?.trim()) continue
			const productCategory = typeof product.category === 'string' ? product.category.trim() : ''
			const knownCategory = availableCategoryPages.find(item => item.toLocaleLowerCase('es') === productCategory.toLocaleLowerCase('es'))
			if (!knownCategory) continue
			const categoryPath = categorySlug(knownCategory)
			categoryCounts.set(categoryPath, (categoryCounts.get(categoryPath) || 0) + 1)
			const subcategory = typeof product.subcategory === 'string' ? product.subcategory.trim() : ''
			if (!subcategory) continue
			if (!getSubcategoryEntries(knownCategory).some(item => toSlug(item.name) === toSlug(subcategory))) continue
			const subcategoryPath = `${categoryPath}/${toSlug(subcategory)}`
			subcategoryCounts.set(subcategoryPath, (subcategoryCounts.get(subcategoryPath) || 0) + 1)
		}
		const indexableCategorySlugs = new Set(
			Array.from(categoryCounts.entries())
				.filter(([, count]) => count >= MINIMUM_INDEXABLE_CATEGORY_PRODUCTS)
				.map(([slug]) => slug)
		)
		const categoryUrls = Array.from(indexableCategorySlugs).map(slug => ({
			url: `${environment.base_url}/categoria/${slug}`,
			changeFrequency: 'weekly' as const,
			priority: 0.8,
		}))
		const subcategoryUrls = Array.from(subcategoryCounts.entries())
			.filter(([path, count]) => indexableCategorySlugs.has(path.split('/')[0]) && count >= MINIMUM_INDEXABLE_CATEGORY_PRODUCTS)
			.map(([path]) => ({
				url: `${environment.base_url}/categoria/${path}`,
				changeFrequency: 'weekly' as const,
				priority: 0.6,
			}))

		return [
			{ url: environment.base_url, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
			...categoryUrls,
			...subcategoryUrls,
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
