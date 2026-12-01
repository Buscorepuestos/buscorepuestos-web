'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useAppSelector } from '../../../redux/hooks'

const principalMenuLinks = [
	{ label: 'Tienda', href: '/tienda' },
	{ label: 'Quiénes somos', href: '/sobre-nosotros' },
	{ label: 'Ayuda', href: '/ayuda' },
	{ label: 'Contacto', href: '/contacto' },
]

const categoryMenu = [
	{ label: 'Accesorios', slug: 'accesorios' },
	{ label: 'Alumbrado', slug: 'alumbrado' },
	{ label: 'Cambio/Embrague', slug: 'cambio-embrague' },
	{ label: 'Carrocería', slug: 'carroceria' },
	{ label: 'Climatización', slug: 'climatizacion' },
	{ label: 'Electricidad', slug: 'electricidad' },
	{ label: 'Motor', slug: 'motor' },
]

const secondaryMenuLinks = categoryMenu.map(item => ({
	label: item.label,
	href: `/categoria/${item.slug}`,
}))

export function Header() {
	const [isMenuOpen, setIsMenuOpen] = useState(false)
	const [isSecondaryMenuOpen, setIsSecondaryMenuOpen] = useState(false)
	const [isProductPage, setIsProductPage] = useState(false)
	const pathname = usePathname()
	const cart = useAppSelector(state => state.cart.items)
	const [cartCount, setCartCount] = useState(0)

	useEffect(() => {
		setIsProductPage(
			['/producto', '/contacto', '/ayuda', '/sobre-nosotros', '/aviso-legal', '/politica-privacidad', '/politica-cookies', '/terminos-condiciones'].some(path => pathname.startsWith(path))
		)
	}, [pathname])

	useEffect(() => setCartCount(cart.length), [cart])

	useEffect(() => {
		setIsMenuOpen(false)
		setIsSecondaryMenuOpen(false)
	}, [pathname])

	const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
	const isProductDetailPage = pathname.startsWith('/producto/')
	const headerClassName = [
		isProductPage
			? `relative top-0 w-full rounded-none lg:mt-6 ${isProductDetailPage ? 'mobile:relative mobile:mt-0' : 'mobile:absolute mobile:top-0 mobile:mt-0'}`
			: 'absolute top-4 sm:top-6 w-[94%]',
		'left-0 right-0 z-20 mx-auto max-w-[1360px] overflow-visible rounded-2xl border border-slate-200/80 bg-white shadow-[0_12px_36px_rgba(15,23,42,0.12)] mobile:border-x-0 mobile:border-t-0 mobile:border-b-2 mobile:border-b-cyan-500 mobile:shadow-[0_4px_16px_rgba(15,23,42,0.10)]',
	].join(' ')

	return (
		<header className={headerClassName}>
			<div className="relative grid min-h-[88px] grid-cols-[minmax(190px,1fr)_auto_minmax(190px,1fr)] items-center gap-6 px-8 lg:px-10 mobile:min-h-[54px] mobile:grid-cols-3 mobile:gap-0 mobile:px-3">
				<button
					type="button"
					aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
					aria-expanded={isMenuOpen}
					onClick={() => setIsMenuOpen(open => !open)}
					className="hidden mobile:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-cyan-600 transition hover:bg-cyan-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-blue"
				>
					<span className="sr-only">Menú</span>
					<span className="flex w-6 flex-col gap-[5px]" aria-hidden="true">
						<span className={`h-[2px] w-6 rounded bg-current transition ${isMenuOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
						<span className={`h-[2px] w-6 rounded bg-current transition ${isMenuOpen ? 'opacity-0' : ''}`} />
						<span className={`h-[2px] w-6 rounded bg-current transition ${isMenuOpen ? '-translate-y-[7px] -rotate-45' : ''}`} />
					</span>
				</button>

				<Link href="/" aria-label="Busco Repuestos, inicio" className="shrink-0 mobile:absolute mobile:left-1/2 mobile:top-1/2 mobile:-translate-x-1/2 mobile:-translate-y-1/2">
					<Image
						src="/nuevo-logo-buscorepuestos.png"
						alt="BuscoRepuestos.com"
						width={150}
						height={63}
						priority
						className="h-auto w-[165px] mobile:w-[116px]"
					/>
				</Link>

				<nav aria-label="Navegación principal" className="mobile:hidden flex items-center justify-center gap-3 lg:gap-5">
					{principalMenuLinks.map(link => (
						<Link
							key={link.href}
							href={link.href}
							aria-current={isActive(link.href) ? 'page' : undefined}
							className={`rounded-xl px-3 py-2 text-[15px] font-semibold transition lg:px-4 lg:text-[26px] ${isActive(link.href) ? 'bg-cyan-50 text-cyan-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}
						>
							{link.label}
						</Link>
					))}
				</nav>

				<Link href="/verificacion-pago" aria-label={`Carrito${cartCount ? `, ${cartCount} productos` : ''}`} className="relative col-start-3 flex h-14 w-fit items-center justify-self-end rounded-xl px-3 transition hover:bg-cyan-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-blue mobile:h-10 mobile:w-10 mobile:justify-self-end mobile:p-1">
					<Image src="/CARRITO.svg" alt="" width={38} height={38} className="h-9 w-9 mobile:h-8 mobile:w-8" />
					{cartCount > 0 && <span className="absolute right-1 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold text-white mobile:-right-0.5 mobile:-top-0.5">{cartCount}</span>}
					<span className="mobile:hidden ml-2 text-base font-semibold text-slate-700">Carrito</span>
				</Link>
			</div>

			<nav aria-label="Categorías" className="mobile:hidden flex min-h-[54px] items-center justify-center gap-2 border-t border-slate-100 px-6 py-2 lg:gap-5 lg:px-10">
				{secondaryMenuLinks.map(link => (
							<Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} className={`whitespace-nowrap rounded-lg px-3 py-2 text-[14px] font-semibold transition lg:px-3 lg:text-[15px] ${isActive(link.href) ? 'bg-cyan-50 text-cyan-800' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>
						{link.label}
					</Link>
				))}
			</nav>

			{isMenuOpen && (
				<nav data-testid="Menu" aria-label="Menú móvil" className="hidden mobile:block absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
					{principalMenuLinks.map(link => (
						<div key={link.href}>
							<div className="flex items-center">
								<Link href={link.href} onClick={() => setIsMenuOpen(false)} aria-current={isActive(link.href) ? 'page' : undefined} className={`flex min-h-12 flex-1 items-center rounded-xl px-4 text-sm font-semibold ${isActive(link.href) ? 'bg-cyan-50 text-cyan-800' : 'text-slate-700 hover:bg-slate-50'}`}>
									{link.label}
								</Link>
								{link.label === 'Tienda' && <button type="button" aria-label="Mostrar categorías" aria-expanded={isSecondaryMenuOpen} onClick={() => setIsSecondaryMenuOpen(open => !open)} className="mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><span className={`transition ${isSecondaryMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true">⌄</span></button>}
							</div>
							{link.label === 'Tienda' && isSecondaryMenuOpen && <div data-testid="secondary-menu" className="ml-4 border-l border-cyan-100 py-1 pl-3">{secondaryMenuLinks.map(sublink => <Link key={sublink.href} href={sublink.href} onClick={() => setIsMenuOpen(false)} className="flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-cyan-800">{sublink.label}</Link>)}</div>}
						</div>
					))}
				</nav>
			)}
		</header>
	)
}
