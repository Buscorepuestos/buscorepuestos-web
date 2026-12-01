export interface BreadcrumbItem {
	name: string
	url: string
}

export function createBreadcrumbListStructuredData(items: BreadcrumbItem[]) {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: item.url,
		})),
	}
}

export function serializeStructuredData(value: unknown): string {
	return JSON.stringify(value).replace(/</g, '\\u003c')
}
