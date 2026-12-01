'use client'
import React, { ChangeEvent, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import CardPrice from '../core/components/cards/CardPrice'
import SearchBar from '../core/components/SearchBar'
import { useAppDispatch, useAppSelector } from '../redux/hooks'
import Filters from '../core/components/filters/filters'
import Facilities from '../core/components/facilities/Facilities'
import NotFoundInStore from '../core/components/notFound/NotFoundInStore'
import FilterTag from '../core/components/filterTag/FilterTag'
import { ChevronRightIcon, ChevronLeftIcon } from '@heroicons/react/24/outline'
import {
	fetchProducts,
	setCurrentPage,
	restoreSearchResults
} from '../redux/features/productSearchSlice'
import { useUserLocation } from '../hooks/useUserLoaction'
import './tienda.css'
import { parseProductSortOrder, ProductSortOrder, shouldShowSearchFallback } from './searchUiState'
import { formatVehicleDescription, getProductAvailability, getProductCondition } from '../lib/productPresentation'

export default function Store() {
	const searchParams = useSearchParams()
	const dispatch = useAppDispatch()
	const {
		error: searchError,
		loading: searchLoading,
		status: searchStatus,
		hasCompletedSearch,
		searchResults,
		currentPage,
		totalPages,
	} = useAppSelector((state) => state.productSearch)
	const skipNextFetch = useRef(false);
	const [inputValue, setInputValue] = useState<string>(() => searchParams.get('q') || '')
	const [selectedCategory, setSelectedCategory] = useState<string | null>(() => searchParams.get('category'))
	const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(() => searchParams.get('subcategory'))
	const [selectedBrand, setSelectedBrand] = useState<string | null>(null)
	const [selectedModel, setSelectedModel] = useState<string | null>(null)
	const [selectedYear, setSelectedYear] = useState<number | null>(null)
	const [referenceQuery, setReferenceQuery] = useState<string | null>(() => searchParams.get('references'))
	const initialSearchParams = useRef(searchParams.toString())

	useEffect(() => {
		if (initialSearchParams.current === searchParams.toString()) {
			initialSearchParams.current = ''
			return
		}
		initialSearchParams.current = searchParams.toString()
		setInputValue(searchParams.get('q') || '')
		setSelectedCategory(searchParams.get('category'))
		setSelectedSubcategory(searchParams.get('subcategory'))
		setSelectedBrand(searchParams.get('brand'))
		setSelectedModel(searchParams.get('model'))
		setSelectedYear(Number(searchParams.get('year')) || null)
		setReferenceQuery(searchParams.get('references'))
		dispatch(setCurrentPage(1))
	}, [searchParams, dispatch])
	const [loadingPurchase, setLoadingPurchase] = useState<string | null>(null)
	const [sortOrder, setSortOrder] = useState<ProductSortOrder>(null);
	const [isTyping, setIsTyping] = useState(false)
	const debounceTimer = useRef<NodeJS.Timeout | null>(null)
	const activeSearchRequest = useRef<{ abort: () => void } | null>(null)

	const { province: userProvince, requestLocation } = useUserLocation();

	const handleSuggestionSelect = (suggestion: string) => {
		setInputValue(suggestion);      // actualiza el input
		dispatch(setCurrentPage(1));    // resetea paginación
		// El useEffect con debounce se encargará de lanzar la búsqueda automáticamente
	};

	// Restaurar búsqueda al volver atrás (antes del resto de useEffects)
	useEffect(() => {
		const saved = sessionStorage.getItem('storeSearchTerm');
		const savedResults = sessionStorage.getItem('storeSearchResults');
		if (saved !== null && savedResults) {
			const snapshot = JSON.parse(savedResults);
			const currentUrl = window.location.pathname + window.location.search;
			if (snapshot.sourceUrl !== currentUrl) {
				sessionStorage.removeItem('storeSearchTerm');
				sessionStorage.removeItem('storeSearchResults');
				return;
			}
			setInputValue(saved);
			setSelectedSubcategory(snapshot.selectedSubcategory ?? null);
			setSelectedCategory(snapshot.selectedCategory ?? null);
			setReferenceQuery(snapshot.referenceQuery ?? null)
			setSelectedBrand(snapshot.selectedBrand ?? null);
			setSelectedModel(snapshot.selectedModel ?? null);
			setSelectedYear(snapshot.selectedYear ?? null);
			setSortOrder(snapshot.sortOrder ?? null);
			dispatch(restoreSearchResults(snapshot));
			skipNextFetch.current = true; // evitar que el efecto de búsqueda vuelva a llamar la API
			sessionStorage.removeItem('storeSearchTerm');
			sessionStorage.removeItem('storeSearchResults');
			requestAnimationFrame(() => window.scrollTo({ top: snapshot.scrollY ?? 0 }));
		}
	}, [
		dispatch
	]);

	// Guardar búsqueda cuando el usuario navega a un producto
	const handleProductClick = (productId: string) => {
		sessionStorage.setItem('storeSearchTerm', inputValue);
		sessionStorage.setItem('storeSearchResults', JSON.stringify({
			sourceUrl: window.location.pathname + window.location.search,
			results: searchResults,
			totalPages,
			currentPage,
			hasCompletedSearch,
			selectedSubcategory,
			selectedCategory,
			referenceQuery,
			selectedBrand,
			selectedModel,
			selectedYear,
			sortOrder,
			scrollY: window.scrollY,
		}));
		setLoadingPurchase(productId);
	};
	useEffect(() => {
		// Pedir la ubicación una sola vez al cargar el componente
		dispatch({ type: 'auth/checkUserStatus' })
		requestLocation();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// useEffect(() => {
		
	// 	if (skipNextFetch.current) return;
	// 	const debounceTimer = setTimeout(() => {
	// 		setLoading(true);
	// 		dispatch(
	// 			fetchProducts({
	// 				searchTerm: inputValue.trim(),
	// 				page: currentPage,
	// 				sortOrder,
	// 				userProvince: sortOrder === 'proximity' ? userProvince : null,
	// 				// Pasamos todos los filtros seleccionados
	// 				subcategory: selectedSubcategory,
	// 				brand: selectedBrand,
	// 				model: selectedModel,
	// 				year: selectedYear,
	// 			})
	// 		).finally(() => setLoading(false));
	// 	}, 500); // 500ms de 
	// 	return () => clearTimeout(debounceTimer);
	// }, [dispatch, inputValue, currentPage, sortOrder, userProvince, selectedSubcategory, selectedBrand, selectedModel, selectedYear]);


	useEffect(() => {
		if (debounceTimer.current) {
			clearTimeout(debounceTimer.current)
		}

		if (skipNextFetch.current) {
			skipNextFetch.current = false; // ← resetear aquí, solo en el último efecto que corre
			return;
		}

		const requestParams = {
			searchTerm: referenceQuery || inputValue.trim() || undefined,
			page: currentPage,
			category: selectedCategory,
			sortOrder,
			userProvince: sortOrder === 'proximity' ? userProvince : null,
			subcategory: selectedSubcategory,
			brand: selectedBrand,
			model: selectedModel,
			year: selectedYear,
		}

		if (inputValue.trim() !== '') {
			setIsTyping(true)
			debounceTimer.current = setTimeout(() => {
				setIsTyping(false)
				activeSearchRequest.current?.abort()
				activeSearchRequest.current = dispatch(fetchProducts(requestParams))
			}, 500)
		} else {
			// ✅ Input vacío → cancelar isTyping, buscar productos por defecto
			setIsTyping(false)
			activeSearchRequest.current?.abort()
			activeSearchRequest.current = dispatch(fetchProducts(requestParams))
			if (!selectedCategory && !selectedSubcategory && !selectedBrand && !selectedModel && !selectedYear && !referenceQuery) window.history.replaceState(null, '', '/tienda')
		}

		return () => {
			if (debounceTimer.current) {
				clearTimeout(debounceTimer.current)
			}
			activeSearchRequest.current?.abort()
		}
	}, [dispatch, inputValue, currentPage, sortOrder, userProvince, selectedCategory, selectedSubcategory, selectedBrand, selectedModel, selectedYear, referenceQuery])

	const handleNextPage = () => {
		if (currentPage < totalPages) {
			dispatch(setCurrentPage(currentPage + 1))
			window.scrollTo({ top: 0, behavior: 'smooth' })
		}
	}

	const handlePrevPage = () => {
		if (currentPage > 1) {
			dispatch(setCurrentPage(currentPage - 1))
			window.scrollTo({ top: 0, behavior: 'smooth' })
		}
	}

	const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
		const newValue = event.target.value;
		setInputValue(newValue);
		setReferenceQuery(null)
		dispatch(setCurrentPage(1));
	};

	const handleSubcategoryChange = (subcategory: string | null) => {
		setSelectedSubcategory(subcategory);
		// Reseteamos los filtros dependientes
		setSelectedBrand(null);
		setSelectedModel(null);
		setSelectedYear(null);
		dispatch(setCurrentPage(1));
	};

	const handleBrandChange = (brand: string | null) => {
		setSelectedBrand(brand)
		// Reseteamos los filtros dependientes
		setSelectedModel(null)
		setSelectedYear(null)
		dispatch(setCurrentPage(1))
	}

	const handleModelChange = (model: string | null) => {
		setSelectedModel(model)
		// Reseteamos el filtro de año
		setSelectedYear(null)
		dispatch(setCurrentPage(1))
	}

	const handleYearChange = (year: number | null) => {
		setSelectedYear(year)
		dispatch(setCurrentPage(1))
	}

	const handleSortOrderChange = (event: ChangeEvent<HTMLSelectElement>) => {
		setSortOrder(parseProductSortOrder(event.target.value));
		dispatch(setCurrentPage(1))
	}

	const handleClearSearch = () => {
		setInputValue('');
		dispatch(setCurrentPage(1));
	};

	const activeFilters = [
		selectedCategory && { type: 'category', value: selectedCategory },
		selectedSubcategory && { type: 'subcategory', value: selectedSubcategory },
		selectedBrand && { type: 'brand', value: selectedBrand },
		selectedModel && { type: 'model', value: selectedModel },
		selectedYear && { type: 'year', value: selectedYear.toString() },
	].filter(Boolean) as { type: string, value: string }[]

	const removeFilter = (filterType: string) => {
		if (filterType === 'category') { setSelectedCategory(null); dispatch(setCurrentPage(1)) }
		else if (filterType === 'subcategory') handleSubcategoryChange(null)
		else if (filterType === 'brand') handleBrandChange(null)
		else if (filterType === 'model') handleModelChange(null)
		else if (filterType === 'year') handleYearChange(null)
	}

	const isSearching = isTyping || searchLoading
	const showSearchFallback = shouldShowSearchFallback({
		hasCompletedSearch,
		isSearching,
		resultCount: searchResults.length,
		status: searchStatus,
	})
	const shouldShowFiltersAndSort = searchResults.length > 0 || isSearching;

	return (
		<main className="m-auto max-w-[1170px] mt-80 mobile:mt-[15vw] xl:w-[95%] lg:w-[90%] md:w-[85%] sm:w-[82%]">
			<div className={shouldShowFiltersAndSort ? 'sm:grid sm:grid-cols-custom-filters sm:gap-10 ' : ''}>
				{
					shouldShowFiltersAndSort && (
						<div className="mobile:hidden">
							<Filters
								onSubcategoryChange={handleSubcategoryChange}
								onBrandChange={handleBrandChange}
								onModelChange={handleModelChange}
								onYearChange={handleYearChange}
								selectedBrand={selectedBrand}
								selectedModel={selectedModel}
								selectedYear={selectedYear}
								selectedSubcategory={selectedSubcategory}
							/>
						</div>
					)
				}

				<div className="flex flex-col gap-5 sm:max-h-[1500rem] mobile:items-center">
					<Facilities
						classNamePrincipal="
							flex w-full my-5 md:gap-14 sm:gap-3 bg-gray-200 font-tertiary-font 
							text-secondary-blue font-semibold h-[5rem] mobile:h-[6rem] justify-center 
							rounded-3xl lg:text-[14px] md:text-[1.1vw] sm:text-[1.2vw] mobile:text-[3.2vw] mobile:px-[2.9rem]
							mobile:grid mobile:grid-cols-2 mobile:gap-0 mobile:w-[85%] mobile:font-normal mobile:py-[1rem]
						"
						classNameImg="lg:w-[1.8vw] md:w-[2.5vw] sm:w-[3vw] mobile:w-[8vw]"
					/>
					<div className={shouldShowFiltersAndSort ? 'flex justify-end' : 'flex justify-center'}>
						<SearchBar
							value={inputValue} // <-- AÑADIDO: El valor del input ahora es controlado por la prop
							onChange={handleInputChange}
							height={'52px'}
							width={'w-[480px] mobile:w-[80vw]'}
							borderColor={'#12B1BB'}
							borderWidth={'2px'}
							onClear={handleClearSearch} // <-- NUEVO: Función para limpiar la búsqueda
							onSuggestionSelect={handleSuggestionSelect} // <-- NUEVO: Prop para manejar la selección de sugerencias
							isLoading={isSearching}
						/>
					</div>
					<div className='mobile:w-full mobile:flex mobile:justify-between mobile:items-center mobile:px-4'>
						{
							shouldShowFiltersAndSort && (
								<div className="sm:hidden mobile:w-full mobile:mt-4 px-[8vw]">
									<Filters
										onSubcategoryChange={handleSubcategoryChange}
										onBrandChange={handleBrandChange}
										onModelChange={handleModelChange}
										onYearChange={handleYearChange}
										selectedBrand={selectedBrand}
										selectedModel={selectedModel}
										selectedYear={selectedYear}
										selectedSubcategory={selectedSubcategory}
									/>
								</div>
							)
						}
						{
							shouldShowFiltersAndSort && (
								<div className="flex w-[100%] mr-11 justify-end sm:my-4">
									<select
										className="border border-gray-300 p-2 rounded mobile:text-sm"
										value={sortOrder || ''}
										onChange={handleSortOrderChange}
									>
									<option value="">
										Relevancia
										</option>
										{/* NUEVA OPCIÓN */}
										<option value="proximity" disabled={!userProvince}>
											Proximidad (más cercanos)
										</option>
										<option value="asc">Precio: Menor a Mayor</option>
										<option value="desc">Precio: Mayor a Menor</option>
									</select>
								</div>
							)
						}

					</div>

					<div className="flex flex-wrap gap-2 w-full mobile:px-6">
						{activeFilters.map((filter) => (
							<FilterTag
								key={filter.type}
								filterName={`${filter.value}`}
								onRemove={() => removeFilter(filter.type)}
							/>
						))}
					</div>
					{isSearching ? (
						<div className="flex justify-center my-4">
							<div className="w-8 h-8 border-4 border-blue-600 border-t-transparent border-solid rounded-full animate-spin"></div>
							<span className="ml-2">Buscando...</span>
						</div>
					) : searchStatus === 'failed' ? (
						<p className="text-center text-red-500">Error: {searchError}</p>
					) : (
						<>
							{searchResults.length > 0 ? (
								<section
									className={
										'grid grid-cols-4 tablet:grid-cols-3 mobile:grid-cols-2 gap-x-6 gap-y-8 mobile:gap-x-3 mobile:gap-y-5 items-stretch justify-items-center'
									}
								>
									{searchResults.map((product: any, index) => (
										<CardPrice
											key={index}
											title={product.title}
											reference={product.mainReference!}
										description={formatVehicleDescription({ brand: product.brand, model: product.articleModel, year: product.year })}
											price={
												product?.buscorepuestosPrice || 0
											}
											image={
												product.images[0]
													? product.images[0]
													: '/nodisponible.png'
											}
											handle={() => handleProductClick(product._id)}
											id={product._id}
											loading={
												loadingPurchase === product._id
											}
											location={product.distributorProvince}
										condition={product.condition || getProductCondition(product.isNewProduct)}
										availability={getProductAvailability(product.stock)}
											shippingIncluded={true}
										/>
									))}
								</section>
							) : showSearchFallback ? (
								<NotFoundInStore />
							) : null}
						</>
					)}
					{
						searchResults.length > 0 && !isSearching && totalPages > 1 && (
							<div className="pagination-controls flex justify-center items-center gap-4 mt-4 mb-4">
								<button
									onClick={handlePrevPage}
									disabled={currentPage <= 1}
								>
									<ChevronLeftIcon className="w-8 h-8 text-primary-blue hover:text-primary-lila" />
								</button>
								<span>{`Página ${currentPage} de ${totalPages}`}</span>
								<button
									onClick={handleNextPage}
									disabled={currentPage >= totalPages}
								>
									<ChevronRightIcon className="w-8 h-8 text-primary-blue hover:text-primary-lila" />
								</button>
							</div>
						)
					}

				</div>
			</div>
		</main>
	)
}
