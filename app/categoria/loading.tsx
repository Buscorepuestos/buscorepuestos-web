export default function CategoryLoading() {
	return (
		<main aria-label="Cargando categoría" aria-busy="true" className="min-h-screen animate-pulse bg-[#f4f7fb] pb-16">
			<div className="mx-auto w-full max-w-[154rem] px-4 pt-[18rem] mobile:pt-[18vw] sm:px-8 lg:px-10">
				<div className="mb-5 h-5 w-48 rounded bg-slate-200" />
				<div className="rounded-[2.8rem] bg-slate-300 px-6 py-12 sm:px-10">
					<div className="h-6 w-52 rounded bg-white/40" />
					<div className="mt-5 h-12 max-w-xl rounded bg-white/40" />
					<div className="mt-4 h-5 max-w-2xl rounded bg-white/30" />
				</div>
				<div className="mt-8 h-10 w-56 rounded bg-slate-200" />
				<div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{Array.from({ length: 8 }, (_, index) => <div key={index} className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white"><div className="aspect-[1.35/1] bg-slate-200" /><div className="space-y-3 p-5"><div className="h-5 rounded bg-slate-200" /><div className="h-4 w-2/3 rounded bg-slate-100" /><div className="h-8 w-1/2 rounded bg-slate-100" /></div></div>)}
				</div>
			</div>
		</main>
	)
}
