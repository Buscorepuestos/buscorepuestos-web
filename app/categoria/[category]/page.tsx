import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { environment } from '../../environment/environment'
import { categories } from '../../core/components/filters/categories'
import { toSlug } from '../../lib/productSeo'
import { createBreadcrumbListStructuredData, serializeStructuredData } from '../../lib/categoryStructuredData'
import CategoryStore from './store'
import SubcategoryBrowser from './SubcategoryBrowser'
import { categorySlug, getPublicProductCount, getSubcategoryEntries, isPublicCategoryIndexable, loadPublicCategory, loadPublicCategoryProducts, menuCategoryAliases, resolveCategory } from '../taxonomy'

export const revalidate = 300

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
	const { category: slug } = await params
	const category = resolveCategory(slug)
	if (!category) return { title: 'Categoría no encontrada | Buscorepuestos', robots: { index: false, follow: false } }
	const categoryPath = categorySlug(category)
	const products = await loadPublicCategoryProducts(categoryPath)
	const canonical = `${environment.base_url}/categoria/${categoryPath}`
	const title = `Repuestos de ${category} | Buscorepuestos`
	const description = products
		? `Encuentra ${getPublicProductCount(products)} piezas publicadas de ${category.toLocaleLowerCase('es')}. Explora categorías y consulta referencias y compatibilidad.`
		: `Explora piezas de ${category.toLocaleLowerCase('es')} por tipo de componente y consulta referencias y compatibilidad en cada ficha.`
	return {
		title,
		description,
		alternates: { canonical },
		openGraph: { title, description, url: canonical },
		...(!isPublicCategoryIndexable(products) ? { robots: { index: false, follow: true } } : {}),
	}
}

export default async function CategoryPage({
	params,
	searchParams,
}: {
	params: Promise<{ category: string }>
	searchParams: Promise<{ page?: string; sortOrder?: string }>
}) {
	const [{ category: slug }, query] = await Promise.all([params, searchParams])
	const category = resolveCategory(slug)
	if (!category) notFound()

	const productCategorySlug = categorySlug(category)
	const publicCategory = await loadPublicCategory(productCategorySlug)
	const subcategoryEntries = getSubcategoryEntries(category)
	const activePublicSubcategories = publicCategory?.subcategories.filter(item => item.active).sort((left, right) =>
		(right.sales90d || 0) - (left.sales90d || 0)
		|| (right.searches30d || 0) - (left.searches30d || 0)
		|| (right.productCount || 0) - (left.productCount || 0)
	)
	const subcategories = (activePublicSubcategories || subcategoryEntries.map(({ name }) => ({ name, slug: toSlug(name) }))).map(({ name, slug }) => ({
		name,
		href: `/categoria/${productCategorySlug}/${slug}`,
	}))
	const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1)
	const sortOrder = query.sortOrder === 'asc' || query.sortOrder === 'desc' ? query.sortOrder : undefined
	const categoryLabel = category === 'CARROCERÍA' ? 'Carrocería' : category.toLocaleLowerCase('es') === category ? category : category.charAt(0) + category.slice(1).toLocaleLowerCase('es')
	const categoryGroupCount = menuCategoryAliases[category]?.length || 1
	const subcategoryHighlights = subcategories.slice(0, 4).map(item => item.name)
	const fallbackCount = publicCategory
		? publicCategory.subcategories.filter(item => item.active).length
		: menuCategoryAliases[category]
			? menuCategoryAliases[category].reduce((total, item) => total + (categories[item as keyof typeof categories]?.length || 0), 0)
			: (categories[category as keyof typeof categories]?.length || 0)

	const breadcrumbData = createBreadcrumbListStructuredData([
		{ name: 'Inicio', url: environment.base_url },
		{ name: categoryLabel, url: `${environment.base_url}/categoria/${productCategorySlug}` },
	])

	return (
		<>
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(breadcrumbData) }} />
		<main className="min-h-screen bg-[#f4f7fb] pb-16">
			<div className="mx-auto w-full max-w-[154rem] px-4 pt-[18rem] mobile:pt-[18vw] sm:px-8 lg:px-10">
				<nav aria-label="Migas de pan" className="mb-5 flex items-center gap-2 text-[1.35rem] font-medium text-slate-500">
					<Link href="/" className="transition hover:text-[#0065ff]">Inicio</Link>
					<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-4 w-4"><path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
					<span aria-current="page" className="font-semibold text-slate-800">{categoryLabel}</span>
				</nav>

				<header className="relative isolate overflow-hidden rounded-[2.8rem] bg-gradient-to-br from-[#092d62] via-[#0758b8] to-[#087f91] px-6 py-10 text-white shadow-[0_2rem_5rem_-2.5rem_rgba(2,48,105,.55)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
					<div aria-hidden="true" className="absolute -right-16 -top-28 h-80 w-80 rounded-full border-[4rem] border-white/5" />
					<div aria-hidden="true" className="absolute -bottom-32 right-[22%] h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />
					<div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
						<div className="max-w-[78rem]">
							<p className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[1.25rem] font-bold uppercase tracking-[0.16em] text-cyan-100">
								<span className="h-2 w-2 rounded-full bg-[#7df4db]" /> Catálogo de recambios
							</p>
							<h1 className="text-[4rem] font-bold leading-[1.05] tracking-tight sm:text-[5.6rem] lg:text-[6.2rem]">Piezas de {categoryLabel}</h1>
							<p className="mt-4 max-w-[66rem] text-[1.55rem] leading-relaxed text-blue-50 sm:text-[1.75rem]">
								Encuentra piezas de {categoryLabel.toLocaleLowerCase('es')} y explora por tipo de componente{subcategoryHighlights.length ? `, como ${subcategoryHighlights.join(', ')}` : ''}. En cada ficha puedes consultar referencias y compatibilidad indicada.
							</p>
							<div className="mt-6 flex flex-wrap gap-3 text-[1.3rem] font-semibold text-white/90">
								<span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">{fallbackCount} tipos de pieza</span>
								{categoryGroupCount > 1 && <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">{categoryGroupCount} familias agrupadas</span>}
								<span className="rounded-full border border-white/20 bg-white/10 px-4 py-2">Referencias y compatibilidad por ficha</span>
							</div>
						</div>
						<a href="#category-products-heading" className="inline-flex min-h-[4.8rem] items-center justify-center gap-2 self-start rounded-2xl bg-white px-6 py-3 text-[1.45rem] font-bold text-[#0758b8] shadow-lg transition hover:-translate-y-0.5 hover:bg-cyan-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white lg:self-end">
							Ver productos
							<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5"><path d="M10 4v12m-5-5 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
						</a>
					</div>
				</header>

				<div className="mt-7">
					<SubcategoryBrowser items={subcategories} />
				</div>

				<div className="mt-10">
					<Suspense fallback={<CategoryProductsFallback />}>
						<CategoryStore category={categoryLabel} categorySlug={productCategorySlug} page={page} sortOrder={sortOrder} basePath={`/categoria/${productCategorySlug}`} />
					</Suspense>
				</div>
			</div>
		</main>
		</>
	)
}

function CategoryProductsFallback() {
	return (
		<section aria-label="Cargando productos" aria-busy="true" className="animate-pulse">
			<div className="mb-5 h-9 w-64 rounded-lg bg-slate-200" />
			<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{Array.from({ length: 8 }, (_, index) => <div key={index} className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white">
					<div className="aspect-[1.35/1] bg-slate-200" />
					<div className="space-y-3 p-5"><div className="h-5 rounded bg-slate-200" /><div className="h-4 w-2/3 rounded bg-slate-100" /><div className="h-8 w-1/2 rounded bg-slate-100" /></div>
				</div>)}
			</div>
		</section>
	)
}
