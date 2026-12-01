import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { environment } from '../../../environment/environment'
import { toSlug } from '../../../lib/productSeo'
import { createBreadcrumbListStructuredData, serializeStructuredData } from '../../../lib/categoryStructuredData'
import CategoryStore from '../store'
import { categorySlug, getPublicProductCount, getSubcategoryEntries, isPublicCategoryIndexable, loadPublicCategory, loadPublicCategoryProducts, resolveCategory } from '../../taxonomy'

export const revalidate = 300

async function resolveSubcategory(category: string, slug: string) {
	const normalizedSlug = decodeURIComponent(slug).toLocaleLowerCase('es')
	const publicCategory = await loadPublicCategory(categorySlug(category))
	if (publicCategory) {
		const publicSubcategory = publicCategory.subcategories.find(item => item.slug === normalizedSlug && item.active)
		return publicSubcategory ? { name: publicSubcategory.name, slug: publicSubcategory.slug } : undefined
	}
	const fallback = getSubcategoryEntries(category).find(item => toSlug(item.name) === normalizedSlug)
	return fallback ? { name: fallback.name, slug: toSlug(fallback.name) } : undefined
}

export async function generateMetadata({ params }: { params: Promise<{ category: string; subcategory: string }> }): Promise<Metadata> {
	const { category: categoryRoute, subcategory: subcategoryRoute } = await params
	const category = resolveCategory(categoryRoute)
	const subcategory = category && await resolveSubcategory(category, subcategoryRoute)
	if (!category || !subcategory) return { title: 'Subcategoría no encontrada | Buscorepuestos', robots: { index: false, follow: false } }
	const categoryPath = categorySlug(category)
	const products = await loadPublicCategoryProducts(categoryPath, subcategory.slug)
	const canonical = `${environment.base_url}/categoria/${categoryPath}/${subcategory.slug}`
	const title = `${subcategory.name} de ${category}: repuestos y piezas | Buscorepuestos`
	const productCount = getPublicProductCount(products)
	const description = products
		? `Encuentra ${productCount} piezas publicadas de ${subcategory.name.toLocaleLowerCase('es')} en ${category.toLocaleLowerCase('es')}. Consulta referencias y compatibilidad.`
		: `Explora ${subcategory.name.toLocaleLowerCase('es')} de ${category.toLocaleLowerCase('es')} y consulta referencias y compatibilidad en cada ficha.`
	return {
		title,
		description,
		alternates: { canonical },
		openGraph: { title, description, url: canonical },
		...(!isPublicCategoryIndexable(products) ? { robots: { index: false, follow: true } } : {}),
	}
}

export default async function SubcategoryPage({
	params,
	searchParams,
}: {
	params: Promise<{ category: string; subcategory: string }>
	searchParams: Promise<{ page?: string; sortOrder?: string }>
}) {
	const [{ category: categoryRoute, subcategory: subcategoryRoute }, query] = await Promise.all([params, searchParams])
	const category = resolveCategory(categoryRoute)
	const subcategory = category && await resolveSubcategory(category, subcategoryRoute)
	if (!category || !subcategory) notFound()

	const categoryLabel = category === 'CARROCERÍA' ? 'Carrocería' : category.charAt(0) + category.slice(1).toLocaleLowerCase('es')
	const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1)
	const sortOrder = query.sortOrder === 'asc' || query.sortOrder === 'desc' ? query.sortOrder : undefined
	const parentPath = `/categoria/${categorySlug(category)}`
	const basePath = `${parentPath}/${subcategory.slug}`
	const breadcrumbData = createBreadcrumbListStructuredData([
		{ name: 'Inicio', url: environment.base_url },
		{ name: categoryLabel, url: `${environment.base_url}${parentPath}` },
		{ name: subcategory.name, url: `${environment.base_url}${basePath}` },
	])

	return (
		<>
		<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(breadcrumbData) }} />
		<main className="min-h-screen bg-[#f4f7fb] pb-16">
			<div className="mx-auto w-full max-w-[154rem] px-4 pt-[18rem] mobile:pt-[18vw] sm:px-8 lg:px-10">
				<nav aria-label="Migas de pan" className="mb-5 flex flex-wrap items-center gap-2 text-[1.35rem] font-medium text-slate-500">
					<Link href="/" className="transition hover:text-[#0065ff]">Inicio</Link>
					<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4"><path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
					<Link href={parentPath} className="transition hover:text-[#0065ff]">{categoryLabel}</Link>
					<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4"><path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
					<span aria-current="page" className="font-semibold text-slate-800">{subcategory.name}</span>
				</nav>

				<header className="relative isolate overflow-hidden rounded-[2.8rem] bg-white px-6 py-8 shadow-sm ring-1 ring-slate-200 sm:px-10 sm:py-10 lg:px-12">
					<div aria-hidden="true" className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-cyan-100/70 blur-2xl" />
					<div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
						<div className="max-w-[80rem]">
							<p className="mb-2 text-[1.25rem] font-bold uppercase tracking-[0.16em] text-[#079da8]">Piezas de {categoryLabel}</p>
							<h1 className="text-[4rem] font-bold leading-[1.05] tracking-tight text-slate-950 sm:text-[5.2rem]">{subcategory.name}</h1>
							<p className="mt-3 max-w-[70rem] text-[1.5rem] leading-relaxed text-slate-600 sm:text-[1.65rem]">
								Encuentra {subcategory.name.toLocaleLowerCase('es')} dentro de {categoryLabel.toLocaleLowerCase('es')}. Compara referencias y consulta la compatibilidad indicada en cada ficha.
							</p>
						</div>
						<Link href={parentPath} className="inline-flex min-h-[4.8rem] shrink-0 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-[1.4rem] font-bold text-slate-700 transition hover:border-[#0aa7b1] hover:bg-[#f1fbfb] hover:text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
							<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
							Ver {categoryLabel.toLocaleLowerCase('es')}
						</Link>
					</div>
				</header>

				<div className="mt-9">
					<Suspense fallback={<section aria-label="Cargando productos" aria-busy="true" className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white"><div className="aspect-[1.35/1] bg-slate-200" /><div className="space-y-3 p-5"><div className="h-5 rounded bg-slate-200" /><div className="h-4 w-2/3 rounded bg-slate-100" /></div></div>)}</section>}>
						<CategoryStore
							category={categoryLabel}
							categorySlug={categorySlug(category)}
							subcategory={subcategory.name}
							subcategorySlug={subcategory.slug}
							page={page}
							sortOrder={sortOrder}
							basePath={basePath}
						/>
					</Suspense>
				</div>
			</div>
		</main>
		</>
	)
}
