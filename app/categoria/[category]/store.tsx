import Image from 'next/image'
import Link from 'next/link'
import { environment } from '../../environment/environment'

interface ProductSearchResult {
	_id: string
	title: string
	images?: string[]
	brand?: string | null
	articleModel?: string | null
	year?: number | null
	mainReference?: string | null
	buscorepuestosPrice?: number | null
	condition?: string | null
	availability?: string | null
}

interface ProductSearchResponse {
	data?: ProductSearchResult[]
	currentPage?: number
	totalPages?: number
	totalResults?: number
}

export default async function CategoryStore({
	category,
	categorySlug,
	subcategory,
	subcategorySlug,
	page = 1,
	sortOrder,
	basePath,
}: {
	category: string
	categorySlug: string
	subcategory?: string
	subcategorySlug?: string
	page?: number
	sortOrder?: 'asc' | 'desc'
	basePath: string
}) {
	let response: ProductSearchResponse | null = null
	let unavailable = false
	try {
		const params = new URLSearchParams({ category: categorySlug, page: String(page) })
		if (subcategorySlug) params.set('subcategory', subcategorySlug)
		if (sortOrder) params.set('sortOrder', sortOrder)
		const result = await fetch(`${environment.api.url}/products/search?${params.toString()}`, {
			next: { revalidate: 300, tags: [`category-products-${categorySlug}-${subcategorySlug || 'all'}`] },
		})
		if (!result.ok) throw new Error(`Category API returned HTTP ${result.status}`)
		response = await result.json()
	} catch (error) {
		unavailable = true
		console.error(`Unable to load ${subcategory || category} category products:`, error)
	}

	const products = Array.isArray(response?.data) ? response.data : []
	const currentPage = response?.currentPage || page
	const totalPages = response?.totalPages || 0
	const totalResults = response?.totalResults || 0
	const title = subcategory || category
	const sortQuery = sortOrder ? `&sortOrder=${sortOrder}` : ''

	return (
		<section aria-labelledby="category-products-heading" className="scroll-mt-8">
			<div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<p className="mb-1 text-[1.25rem] font-bold uppercase tracking-[0.16em] text-[#079da8]">Catálogo disponible</p>
					<h2 id="category-products-heading" className="text-[3.4rem] font-bold text-slate-900 sm:text-[4rem]">Productos de {title}</h2>
					<p className="mt-1 text-[1.45rem] text-slate-600">Piezas publicadas y disponibles para consultar.</p>
				</div>
				{!unavailable && (
					<div className="flex flex-wrap items-center gap-3 sm:justify-end">
						<p className="text-[1.35rem] font-medium text-slate-500">{totalResults ? `${totalResults} productos disponibles` : '0 productos'}</p>
						<form method="get" action={basePath} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5">
							<label htmlFor="category-sort" className="sr-only">Ordenar productos</label>
							<select id="category-sort" name="sortOrder" defaultValue={sortOrder || ''} className="min-h-[3.8rem] rounded-lg bg-transparent px-2 text-[1.25rem] font-semibold text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
								<option value="">Relevancia</option>
								<option value="asc">Precio: menor a mayor</option>
								<option value="desc">Precio: mayor a menor</option>
							</select>
							<button type="submit" className="min-h-[3.8rem] rounded-lg bg-slate-900 px-4 text-[1.2rem] font-bold text-white transition hover:bg-slate-700">Aplicar</button>
						</form>
					</div>
				)}
			</div>

			{unavailable ? (
				<div className="rounded-[2.4rem] border border-amber-200 bg-amber-50 px-6 py-10 text-center sm:px-10">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-sm">
						<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6"><path d="M12 8v4m0 4h.01M10.3 3.8 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
					</div>
					<h3 className="mt-4 text-[2.4rem] font-bold text-slate-900">No pudimos cargar el catálogo</h3>
					<p className="mx-auto mt-2 max-w-[58rem] text-[1.45rem] leading-relaxed text-slate-600">El servicio de productos no está disponible ahora mismo. Vuelve a intentarlo en unos minutos o busca la pieza desde la tienda.</p>
					<Link href="/tienda" className="mt-5 inline-flex min-h-[4.6rem] items-center justify-center rounded-xl bg-[#0065ff] px-6 py-3 text-[1.4rem] font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">Ir a la tienda</Link>
				</div>
			) : products.length ? (
				<>
					<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
						{products.map(product => {
							const image = product.images?.find(value => typeof value === 'string' && value.length > 0) || '/nodisponible.png'
							const price = product.buscorepuestosPrice == null ? null : Number(product.buscorepuestosPrice)
							const vehicle = [product.brand, product.articleModel, product.year].filter(Boolean).join(' · ')
							return (
								<li key={product._id} className="group overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-[0_1.4rem_3.2rem_-2rem_rgba(15,47,82,.35)]">
									<Link href={`/producto/${product._id}`} className="flex h-full flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600">
										<div className="relative aspect-[1.35/1] overflow-hidden bg-slate-100">
											<Image src={image} alt={`Fotografía de ${product.title}`} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition duration-300 group-hover:scale-[1.04]" />
											<span className="absolute left-3 top-3 rounded-full border border-white/80 bg-white/95 px-3 py-1 text-[1.1rem] font-bold text-emerald-700 shadow-sm">{product.availability || 'Disponible'}</span>
										</div>
										<div className="flex flex-1 flex-col p-4 sm:p-5">
											{product.condition && <span className="mb-2 w-fit rounded-full bg-blue-50 px-3 py-1 text-[1.1rem] font-semibold text-blue-700">{product.condition}</span>}
											<h3 className="line-clamp-2 min-h-[4.2rem] text-[1.55rem] font-bold leading-snug text-slate-900 transition group-hover:text-[#0065ff]">{product.title}</h3>
											{vehicle && <p className="mt-2 line-clamp-1 text-[1.3rem] text-slate-600">{vehicle}</p>}
											<p className="mt-1 truncate text-[1.25rem] text-slate-500">Ref. {product.mainReference || 'Consultar'}</p>
											<div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
												<p className="text-[2.5rem] font-extrabold leading-none tracking-tight text-slate-900">{price !== null && Number.isFinite(price) && price > 0 ? <>{price.toFixed(2).replace('.', ',')}<span className="ml-1 text-[1.8rem]">€</span></> : <span className="text-[1.6rem]">Consultar</span>}</p>
												<span className="inline-flex min-h-[3.8rem] items-center justify-center rounded-xl bg-[#0065ff] px-4 text-[1.25rem] font-bold text-white transition group-hover:bg-blue-700">Ver pieza</span>
											</div>
										</div>
									</Link>
								</li>
							)
						})}
					</ul>

					{totalPages > 1 && (
						<nav aria-label="Paginación de productos" className="mt-8 flex flex-wrap items-center justify-center gap-2">
							{currentPage > 1 ? (
								<Link href={`${basePath}?page=${currentPage - 1}${sortQuery}#category-products-heading`} className="inline-flex min-h-[4.4rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[1.35rem] font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700">
									<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4"><path d="m12 4-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>Anterior
								</Link>
							) : <span className="inline-flex min-h-[4.4rem] items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 text-[1.35rem] font-semibold text-slate-300" aria-disabled="true">Anterior</span>}
							<span aria-live="polite" className="min-h-[4.4rem] rounded-xl bg-slate-900 px-5 py-3 text-[1.35rem] font-bold text-white">Página {currentPage} de {totalPages}</span>
							{currentPage < totalPages ? (
								<Link href={`${basePath}?page=${currentPage + 1}${sortQuery}#category-products-heading`} className="inline-flex min-h-[4.4rem] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[1.35rem] font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700">
									Siguiente<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4"><path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
								</Link>
							) : <span className="inline-flex min-h-[4.4rem] items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 text-[1.35rem] font-semibold text-slate-300" aria-disabled="true">Siguiente</span>}
						</nav>
					)}
				</>
			) : (
				<div className="rounded-[2.4rem] border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
					<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#0065ff]">
						<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-7 w-7"><path d="M7 7h10M7 12h6m-8 9 2.5-4H19a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
					</div>
					<h3 className="mt-4 text-[2.5rem] font-bold text-slate-900">Todavía no hay piezas para mostrar</h3>
					<p className="mx-auto mt-2 max-w-[58rem] text-[1.45rem] leading-relaxed text-slate-600">Estamos ampliando el catálogo de {title.toLocaleLowerCase('es')}. También puedes buscar por nombre, referencia o vehículo.</p>
					<Link href="/tienda" className="mt-5 inline-flex min-h-[4.6rem] items-center justify-center rounded-xl bg-[#0065ff] px-6 py-3 text-[1.4rem] font-bold text-white transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">Buscar en la tienda</Link>
				</div>
			)}
		</section>
	)
}
