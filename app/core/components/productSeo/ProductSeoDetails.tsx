import Link from 'next/link'
import type { ProductMongoInterface } from '../../../redux/interfaces/product.interface'
import { environment } from '../../../environment/environment'
import Warranties from '../warranties/Warranties'
import { buildProductFaqs, getProductSeoFacts } from '../../../lib/productSeoTemplate'

export default function ProductSeoDetails({ product }: { product: ProductMongoInterface }) {
	const facts = getProductSeoFacts(product)
	const faqs = buildProductFaqs(product)
	const compatibility = [facts.brand, facts.model, facts.version, facts.year].filter(Boolean).join(' · ')
	const productUrl = `${environment.base_url}/producto/${encodeURIComponent(product._id)}`
	const shippingQuestion = `hola cual es el tiempo de envio de esta pieza? ${productUrl}`
	const shippingWhatsAppUrl = `https://wa.me/34611537631?text=${encodeURIComponent(shippingQuestion)}`
	const details: Array<[string, string]> = [
		['Categoría', facts.category],
		['Pieza', facts.piece],
		['Posición', facts.position],
		['Vehículo compatible', compatibility],
		['Versión', facts.version],
		['Año', facts.year],
		['Motor', facts.engine],
		['Código del motor', facts.engineCode],
		['Referencia', facts.reference],
		['Referencia OEM', facts.oemReference],
		['Referencia Buscorepuestos', facts.buscorepuestosReference],
		['Referencia del distribuidor', facts.distributorReference],
		['SKU', facts.sku],
		['Estado', facts.condition],
		['Ubicación del distribuidor', facts.province],
		['Precio', facts.price],
		['Disponibilidad', typeof product.stock === 'boolean' ? (product.stock ? 'Disponible' : 'No disponible') : ''],
		['Envío', 'Envío incluido · plazo indicado: 24/72 h'],
		['Garantía', '2 años · consulta las condiciones de garantía y devolución'],
	].filter((detail): detail is [string, string] => Boolean(detail[1]))

	return (
		<div className="mx-auto mt-10 w-full max-w-[1540px] px-[2vw] pb-12">
			<section aria-labelledby="product-seo-details-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
				<h2 id="product-seo-details-heading" className="text-[2rem] font-bold text-slate-900 sm:text-[2.5rem]">Descripción y compatibilidad</h2>
				<p className="mt-3 leading-relaxed text-slate-700">
					{facts.piece ? `Pieza: ${facts.piece}.` : `Producto: ${product.title}.`}
					{compatibility ? ` Compatibilidad indicada: ${compatibility}.` : ''}
					{facts.reference ? ` Referencia principal: ${facts.reference}.` : facts.sku ? ` SKU: ${facts.sku}.` : ''}
					{facts.condition ? ` Estado: ${facts.condition}.` : ''}
					{facts.province ? ` Ubicación del distribuidor: ${facts.province}.` : ''}
				</p>
				{facts.observations && <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{facts.observations}</p>}
				<dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
					{details.map(([label, value]) => <div key={label}>
						<dt className="text-sm font-semibold text-slate-500">{label}</dt>
						<dd className="mt-0.5 text-slate-900">{value}</dd>
					</div>)}
				</dl>
				{facts.equivalentReferences.length > 0 && <div className="mt-5">
					<h3 className="text-sm font-semibold text-slate-500">Referencias equivalentes</h3>
					<ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
						{facts.equivalentReferences.map(reference => <li key={reference}><Link className="text-blue-700 underline underline-offset-2" href={`/tienda?q=${encodeURIComponent(reference)}`}>{reference}</Link></li>)}
					</ul>
				</div>}
			</section>

			{faqs.length > 0 && <section aria-labelledby="product-faq-heading" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
				<h2 id="product-faq-heading" className="text-[2rem] font-bold text-slate-900 sm:text-[2.5rem]">Preguntas frecuentes sobre esta pieza</h2>
				<div className="mt-3 divide-y divide-slate-200">
					{faqs.map(item => <details key={item.question} className="py-3">
						<summary className="cursor-pointer font-semibold text-slate-800">{item.question}</summary>
						<p className="mt-2 leading-relaxed text-slate-700">{item.answer}</p>
						{item.shippingContact && <p className="mt-2 leading-relaxed text-slate-700">
							Para consultar el tiempo de envío de esta pieza, <a
								href={shippingWhatsAppUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline font-semibold text-[#128C7E] no-underline transition-colors hover:text-[#0b665f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
							>escríbenos por WhatsApp</a>.
						</p>}
						{item.warrantyDetails && <div className="mt-2 leading-relaxed text-slate-700">
							Consulta las condiciones de <Warranties inline buttonLabel="garantía y devolución" />.
						</div>}
					</details>)}
				</div>
			</section>}
		</div>
	)
}
