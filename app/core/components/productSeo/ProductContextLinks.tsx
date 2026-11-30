import Link from 'next/link'
import type { ProductSeoLink } from '../../../lib/productSeo'

interface ProductContextLinksProps {
	links: ProductSeoLink[]
	references: string[]
}

export default function ProductContextLinks({ links, references }: ProductContextLinksProps) {
	const visibleLinks = links.filter(link => link.label && !['-', '—'].includes(link.label.trim()))
	if (visibleLinks.length === 0 && references.length === 0) return null

	return (
		<aside aria-label="Explorar productos relacionados" className="hidden sm:block mx-auto w-full max-w-[1540px] px-[2vw] pb-4">
			{visibleLinks.length > 0 && (
				<div className="flex flex-wrap items-center gap-2 mobile:flex-nowrap mobile:gap-1.5 mobile:overflow-x-auto mobile:whitespace-nowrap mobile:[scrollbar-width:none]">
					<span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400 mobile:sticky mobile:left-0 mobile:z-10 mobile:bg-[#f3f4f6] mobile:py-1">Explora</span>
					{visibleLinks.map((link, index) => (
						<Link key={`${link.href}-${index}`} href={link.href} className="inline-flex shrink-0 items-center rounded-full border border-cyan-100 bg-cyan-50/60 px-3 py-1.5 text-xs font-medium text-cyan-800 transition-colors hover:border-cyan-300 hover:bg-cyan-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 mobile:px-2.5 mobile:py-1 mobile:text-[10px]">
							{link.actionLabel || `Ver ${link.label}`}
						</Link>
					))}
				</div>
			)}
			{references.length > 0 && (
				<div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 mobile:mt-2 mobile:text-[10px]">
					<span className="font-semibold">Referencias relacionadas</span>
					{references.map((reference, index) => (
						<span key={reference}>
							{index > 0 && <span aria-hidden="true"> · </span>}
							<Link href={`/tienda?q=${encodeURIComponent(reference)}`} className="text-primary-blue hover:underline">{reference}</Link>
						</span>
					))}
				</div>
			)}
		</aside>
	)
}
