'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'

export interface SubcategoryLink {
	name: string
	href: string
}

export default function SubcategoryBrowser({ items }: { items: SubcategoryLink[] }) {
	const [query, setQuery] = useState('')
	const [expanded, setExpanded] = useState(false)
	const filteredItems = useMemo(() => {
		const normalizedQuery = query.trim().toLocaleLowerCase('es')
		return normalizedQuery
			? items.filter(item => item.name.toLocaleLowerCase('es').includes(normalizedQuery))
			: items
	}, [items, query])
	const visibleItems = query || expanded ? filteredItems : filteredItems.slice(0, 12)

	return (
		<section aria-labelledby="category-explore-heading" className="rounded-[2.4rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
			<div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
				<div>
					<p className="mb-2 text-[1.25rem] font-bold uppercase tracking-[0.16em] text-[#079da8]">Encuentra lo que necesitas</p>
					<h2 id="category-explore-heading" className="text-[3rem] font-bold text-slate-900 sm:text-[3.6rem]">Explora por tipo de pieza</h2>
					<p className="mt-2 text-[1.5rem] text-slate-600">Elige una subcategoría o busca una pieza concreta.</p>
				</div>
				<label className="relative block w-full md:max-w-[32rem]">
					<span className="sr-only">Buscar subcategorías</span>
					<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400">
						<circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
						<path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
					</svg>
					<input
						value={query}
						onChange={event => setQuery(event.target.value)}
						placeholder="Ej. faro, puerta, motor..."
						className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-[1.45rem] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0aa7b1] focus:bg-white focus:ring-4 focus:ring-[#0aa7b1]/10"
					/>
				</label>
			</div>

			<div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
				<p className="text-[1.35rem] text-slate-500" aria-live="polite">
					{query ? `${filteredItems.length} resultados` : `${items.length} subcategorías`}
				</p>
				{!query && items.length > 12 && (
					<button
						type="button"
						onClick={() => setExpanded(value => !value)}
						className="rounded-full px-4 py-2 text-[1.35rem] font-semibold text-[#0065ff] transition hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
					>
						{expanded ? 'Ver menos' : `Ver todas (${items.length})`}
					</button>
				)}
			</div>

			{visibleItems.length ? (
				<ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{visibleItems.map(item => (
						<li key={item.href}>
							<Link
								href={item.href}
								className="group flex min-h-[5.8rem] items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[1.4rem] font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-[#0aa7b1]/60 hover:bg-[#f2fbfb] hover:text-slate-950 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
							>
								<span>{item.name}</span>
								<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#079da8]">
									<path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
								</svg>
							</Link>
						</li>
					))}
				</ul>
			) : (
				<div className="mt-5 rounded-2xl bg-slate-50 px-5 py-8 text-center">
					<p className="text-[1.5rem] font-semibold text-slate-800">No encontramos esa subcategoría</p>
					<p className="mt-1 text-[1.35rem] text-slate-500">Prueba con otro nombre o revisa la lista completa.</p>
				</div>
			)}
		</section>
	)
}
