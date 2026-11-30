import Link from 'next/link'
import type { ProductSeoLink } from '../../../lib/productSeo'

interface ProductBreadcrumbsProps {
	links: ProductSeoLink[]
	productTitle: string
}

export default function ProductBreadcrumbs({ links, productTitle }: ProductBreadcrumbsProps) {
	const visibleLinks = links.filter(link => link.label && !['-', '—'].includes(link.label.trim()))
	return (
		<nav aria-label="Migas de pan" className="hidden sm:block mx-auto w-full max-w-[1540px] px-[2vw] pt-5 pb-2">
			<ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs mobile:flex-nowrap mobile:gap-x-1.5 mobile:overflow-x-auto mobile:whitespace-nowrap mobile:text-[10px] text-gray-500 mobile:[scrollbar-width:none]">
				<li><Link href="/" className="transition-colors hover:text-primary-blue hover:underline">Inicio</Link></li>
				{visibleLinks.map((link, index) => (
					<li key={`${link.label}-${index}`} className="flex items-center gap-2">
						<span aria-hidden="true" className="text-gray-300">/</span>
						<Link href={link.href} className="transition-colors hover:text-primary-blue hover:underline">{link.label}</Link>
					</li>
				))}
				<li className="flex items-center gap-2" aria-current="page">
					<span aria-hidden="true" className="text-gray-300">/</span>
						<span className="max-w-[38rem] truncate font-semibold text-gray-800 mobile:max-w-[12rem]" title={productTitle}>{productTitle}</span>
				</li>
			</ol>
		</nav>
	)
}
