import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Carousel from '../../core/components/carousel/carousel'
import ProductTitle from '../../core/components/productTitle/productTitle'
import ProductInfo from '../../core/components/productInfo/productInfo'
import PaymentMethod from '../../core/components/paymentMethod/paymentMethod'
import ProductPrice from '../../core/components/productPrice/productPrice'
import Facilities from '../../core/components/facilities/Facilities'
import { ProductMongoInterface } from '../../redux/interfaces/product.interface'
import { environment } from '../../environment/environment'
import { PartInterface } from '../../types/metasync/product'
import { AxiosResponse } from 'axios'
import axios from 'axios'
import Warranties from '../../core/components/warranties/Warranties'
import RelatedProducts from '../../core/components/relatedProducts/RelatedProducts'
import ProductBreadcrumbs from '../../core/components/productSeo/ProductBreadcrumbs'
import ProductContextLinks from '../../core/components/productSeo/ProductContextLinks'
import ProductSeoDetails from '../../core/components/productSeo/ProductSeoDetails'
import ValidadorMatricula from '../../core/components/matriculaInput/MatriculaInput'
import { getEquivalentReferences, getProductSeoLinks } from '../../lib/productSeo'
import { createProductStructuredData, serializeStructuredData } from '../../lib/productStructuredData'
import { getProductCondition } from '../../lib/productPresentation'
import { buildProductSeoPresentation } from '../../lib/productSeoTemplate'
import '../product.css'
const paymentOptions = [
	{
		src: '/tarjeta.svg',
		alt: 'tarjeta',
		subtitle: 'Pago con tarjeta',
		width: 56,
		height: 56,
		className: `xl:w-[3.4vw] lg:w-[4.5vw] md:w-[4.8vw] sm:w-[6vw] mobile:w-[12vw]`,
	},
	{
		src: '/transferencia.svg',
		alt: 'transferencia',
		subtitle: 'Transferencia',
		width: 50,
		height: 50,
		className: `xl:w-[3vw] lg:w-[4vw] md:w-[4.3vw] sm:w-[5.5vw] mobile:w-[11vw]`,
	},
	{
		src: '/paypal-product.png',
		alt: 'paypal;',
		subtitle: 'Paypal',
		width: 35,
		height: 35,
		className: `xl:w-[3vw] lg:w-[3vw] md:w-[3.3vw] sm:w-[4vw] mobile:w-[12vw]`,
	},
	{
		src: '/plazos.svg',
		alt: 'plazos',
		subtitle: 'Pago a plazos',
		width: 45,
		height: 45,
		className: `xl:w-[3vw] lg:w-[4vw] md:w-[4.4vw] sm:w-[5.5vw] mobile:w-[11vw]`,
	},
]

const fetchProductData = async (id: string): Promise<ProductMongoInterface | null> => {
	try {
		const response = await axios.get(
			`${environment.api.url}/products/product-mongo/${encodeURIComponent(id)}`,
			{ timeout: 10000 }
		)
		return response.data?.data || null
	} catch (error) {
		if (axios.isAxiosError(error) && error.response?.status === 404) return null
		throw error
	}
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
	const { id } = await params
	const data = await fetchProductData(id)
	if (!data || data.isPublished === false) return { title: 'Producto no encontrado | Buscorepuestos', robots: { index: false, follow: false } }
	const canonical = `${environment.base_url}/producto/${encodeURIComponent(id)}`
	const seo = buildProductSeoPresentation(data, canonical)

	return {
		title: seo.title,
		description: seo.description,
		alternates: { canonical },
		robots: { index: seo.indexable, follow: true },
		openGraph: {
			title: seo.title,
			description: seo.description,
			url: canonical,
			type: 'website',
			images: data.images?.map((image) => ({ url: image })) || [],
		},
	}
}

// const validateMetasyncProduct = async (
// 	refLocal: string,
// 	idCompany: string
// ): Promise<AxiosResponse<PartInterface>> => {
// 	try {
// 		const response = await axios.get(
// 			`${environment.api.url}/metasync/inventory/product/${refLocal}/${idCompany}`
// 		)
// 		return response
// 	} catch (error) {
// 		console.error('Error fetching metasync product:', error)
// 		throw error
// 	}
// }

export default async function Product({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params
	const data = await fetchProductData(id)
	if (!data || data.isPublished === false) notFound()
	const relatedRes = await fetch(
		`${environment.api.url}/products/related/${id}?limit=8`,
		{ cache: 'no-store' }
	).then(r => r.json()).catch(() => ({ data: [] }))

	const relatedProducts = relatedRes.data || []
	let metasyncProduct: AxiosResponse<PartInterface> | null = null

	// if (data.isMetasync) {
	// 	metasyncProduct = await validateMetasyncProduct(
	// 		data.refLocal!,
	// 		data.idEmpresa!
	// 	)
	// }

	const buscoRepuestoPriceNew = () => {
		if (data?.buscorepuestosPrice) {
			const priceWithMarkup = data.buscorepuestosPrice * 1.3
			const rounder = Math.ceil(priceWithMarkup / 10) * 10
			return rounder
		}
	}
	const discountRounded = Math.ceil(data?.discount || 0)
	const buscoRepuestoPrice = (data?.buscorepuestosPrice || 0).toFixed(2)

	const brandLabel = data.brand
		? data.brand.charAt(0).toUpperCase() + data.brand.slice(1).toLowerCase()
		: 'Vehículo'

	const ArticleModelLabel = data.articleModel
		? data.articleModel.charAt(0).toUpperCase() + data.articleModel.slice(1).toLowerCase()
		: 'Vehículo'
	const productSeoLinks = getProductSeoLinks(data)
	const equivalentReferences = getEquivalentReferences(data)
	const canonicalUrl = `${environment.base_url}/producto/${encodeURIComponent(id)}`
	const seoPresentation = buildProductSeoPresentation(data, canonicalUrl)
	const productStructuredData = createProductStructuredData(data, canonicalUrl, productSeoLinks, equivalentReferences)

	return (
		<>
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(productStructuredData) }} />
			<ProductBreadcrumbs links={productSeoLinks} productTitle={data.title} />
			<ProductContextLinks links={productSeoLinks} references={equivalentReferences} />
			<div className="product-page-background min-h-screen">
				<div className="w-full max-w-[1540px] mx-auto mt-[2vw] grid grid-cols-[minmax(0,1.08fr)_minmax(460px,0.92fr)] mobile:flex mobile:flex-col gap-6 mobile:gap-0 px-[2vw] mobile:px-[3vw] items-start">
					<div className="w-full min-w-0 bg-transparent [&_.carousel-container]:bg-transparent [&_.swiper-slide]:bg-transparent">
						{data && (
							<div className="hidden mobile:block">
								<ProductTitle
									title={seoPresentation.h1}
									refNumber={data.mainReference}
									productName={data.version}
									imageSrc="/COMPARTIR.svg"
									showSecondaryDetails={false}
								/>
							</div>
						)}
						{/* <div className="w-full px-[4vw] py-[2.5vw] bg-[#f0fbfc] sm:hidden">
							<p className="font-tertiary-font text-[3.2vw] text-dark-grey leading-snug">
								<span className="font-semibold">Compatible con: </span>
								<span className="text-secondary-blue font-bold">
									{brandLabel}
									{ArticleModelLabel !== 'Vehículo' && ` ${ArticleModelLabel}`}
								</span>
							</p>
						</div> */}
						<div className="w-full px-[2vw] pt-[2vw] mb-[0.1vw] bg-transparent sm:hidden">
							<div className="inline-flex max-w-full items-center gap-[2vw] bg-green-50 border border-green-200 rounded-full px-[3vw] py-[1.5vw]">
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="14" height="14"
									viewBox="0 0 24 24"
									fill="none"
									stroke="#16a34a"
									strokeWidth="2.5"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="flex-shrink-0"
								>
									<polyline points="20 6 9 17 4 12" />
								</svg>
								<p className="font-tertiary-font text-[2.8vw] text-green-700 font-semibold leading-snug">
									Compatible con:{' '}
									<span className="text-green-800 font-bold">
										{brandLabel}
										{ArticleModelLabel !== 'Vehículo' && ` ${ArticleModelLabel}`}
									</span>
								</p>
							</div>
						</div>
						<Carousel
							images={data?.images.map((image) => ({ image })) || []}
							productTitle={data.title}
						/>

						<Facilities isProductPage={true} />
						<div className="px-[4vw] mb-6 mt-[3vw] sm:hidden">
							<Warranties compact />
						</div>
						<div className='sm:hidden'>
							{data && (
								<ProductInfo
									vehicleVersion={data.version}
									engine={data.engine}
									engineCode={data.engineCode}
									oemReference={data.mainReference}
									observations={data.observations}
									vehicleBrand={data.brand}
									articleModel={data.articleModel}
									condition={data.condition && !['-', '—'].includes(data.condition.trim()) ? data.condition : getProductCondition(data.isNewProduct)}
								/>
							)}
						</div>
						<div className="mobile:hidden mt-0">
							<div className="mb-4">
								<PaymentMethod
									paymentOptions={paymentOptions}
								/>
							</div>
							<ValidadorMatricula productTitle={data?.title || data?.subcategory || 'Repuesto'} />
						</div>
					</div>
					{/* <div className="hidden mobile:block w-full h-[2px] bg-secondary-blue mb-6 mobile:mb-[2vw]" /> */}
					<div className="w-full min-w-0 bg-white border border-[#dff5f7] rounded-none overflow-hidden shadow-[0_8px_24px_rgba(18,177,187,0.08)]">
						{data && (
							<div className="block mobile:hidden">
								<ProductTitle
									title={seoPresentation.h1}
									refNumber={data.mainReference}
									productName={data.version}
									imageSrc="/COMPARTIR.svg"
									showSecondaryDetails={false}
								/>
							</div>
						)}
						<div className="mobile:hidden px-6 pt-5">
							<div className="inline-flex max-w-full items-center gap-3 bg-green-50 border border-green-200 rounded-full px-4 py-2">
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="16" height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="#16a34a"
									strokeWidth="2.5"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="flex-shrink-0"
								>
									<polyline points="20 6 9 17 4 12" />
								</svg>
								<p className="font-tertiary-font text-[14px] text-green-700 font-semibold leading-snug">
									Compatible con:{' '}
									<span className="text-green-800 font-bold">
										{brandLabel}
										{ArticleModelLabel !== 'Vehículo' && ` ${ArticleModelLabel}`}
									</span>
								</p>
							</div>
						</div>
						<div>
							<ProductPrice
								price={buscoRepuestoPrice}
								shippingInfo="Envío e IVA incluido"
								warningImgSrc="/info.svg"
								originalPrice={buscoRepuestoPriceNew() || 0}
								discount={
									discountRounded ? `${discountRounded}%` : ''
								}
								button1Props={{
									type: 'secondary',
								}}
								button2Props={{
									type: 'tertiary',
									labelName: 'Comprar',
									bg: 'bg-primary-blue',
									hoverBg: 'hover:bg-primary-lila',
									hoverBc: 'hover:border-primary-lila',
									hoverText: 'hover:text-white',
									borderColor: 'border-primary-blue',
								}}
								data={data}
								stock={
									// metasyncProduct === null
									// 	? undefined
									// 	: metasyncProduct.data.reserva
									undefined
								}
							/>
						</div>
						<div className='mobile:hidden mt-4'>
							{data && (
								<ProductInfo
									vehicleVersion={data.version}
									engine={data.engine}
									engineCode={data.engineCode}
									oemReference={data.mainReference}
									observations={data.observations}
									vehicleBrand={data.brand}
									articleModel={data.articleModel}
									condition={data.condition && !['-', '—'].includes(data.condition.trim()) ? data.condition : getProductCondition(data.isNewProduct)}
								/>
							)}
						</div>
						<div className="mobile:hidden px-6 mt-4 pb-8">
							<Warranties compact />
						</div>

						{/* ── CROSS-SELL — mobile ── */}
						<RelatedProducts productId={id} brand={data.brand} />
						<div className="sm:hidden">
							<ValidadorMatricula productTitle={data?.title || data?.subcategory || 'Repuesto'} />
						</div>
					</div>
					<div className="hidden mobile:block w-full h-[2px] bg-secondary-blue mb-6 mt-[1.5vw] mobile:mt-[3vw]" />
					<div className="hidden mobile:flex mobile:w-full mobile:justify-center mobile:px-0 mt-8">
						<div className="flex w-full justify-center mb-6">
							<PaymentMethod paymentOptions={paymentOptions} />
						</div>
					</div>
				</div>
				<ProductSeoDetails product={data} />
			</div>
		</>
	)
}
