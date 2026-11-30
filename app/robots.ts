import type { MetadataRoute } from 'next'
import { environment } from './environment/environment'

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			{ userAgent: '*', allow: '/', disallow: ['/admin/', '/shopping-cart/', '/verificacion-pago/', '/pago-exitoso/'] },
			{ userAgent: 'OAI-SearchBot', allow: '/' },
		],
		sitemap: `${environment.base_url}/sitemap.xml`,
		host: environment.base_url,
	}
}
