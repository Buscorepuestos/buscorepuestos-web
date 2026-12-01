'use client'
import React, { ChangeEvent, useEffect, useRef, useState, use } from 'react'
import { useSearchParams } from 'next/navigation'
import CardPrice from '../../core/components/cards/CardPrice'
import SearchBar from '../../core/components/SearchBar'
import { useAppDispatch, useAppSelector } from '../../redux/hooks'
import Filters from '../../core/components/filters/filters'
import Facilities from '../../core/components/facilities/Facilities'
import { ChevronRightIcon, ChevronLeftIcon } from '@heroicons/react/24/outline'
import NotFoundInStore from '../../core/components/notFound/NotFoundInStore' // Importado para el caso de no encontrar resultados
import '../tienda.css'
import { fetchProducts, setCurrentPage, restoreSearchResults } from '../../redux/features/productSearchSlice'
import { useUserLocation } from '../../hooks/useUserLoaction'
import FilterTag from '../../core/components/filterTag/FilterTag'
import { parseProductSortOrder, ProductSortOrder, shouldShowSearchFallback } from '../searchUiState'
import { formatVehicleDescription, getProductAvailability, getProductCondition } from '../../lib/productPresentation'

export default function Store({ params }: { params: Promise<{ search: string }> }) {
    const skipNextFetch = useRef(false);
    const dispatch = useAppDispatch();
    const { search } = use(params)
    const searchParams = useSearchParams()

    const {
        searchResults: products,
        loading: loadingSearch, // Renombrado para evitar conflicto con el estado local 'loading'
        error,
        status: searchStatus,
        hasCompletedSearch,
        currentPage,
        totalPages
    } = useAppSelector(state => state.productSearch);

    // --- ESTADOS LOCALES ---
    const [inputValue, setInputValue] = useState<string>(() => decodeURIComponent(search || ''));
    const [selectedSubcategory, setSelectedSubcategory] = useState<string | null>(null);
    const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
    const [selectedModel, setSelectedModel] = useState<string | null>(null);
    const [selectedYear, setSelectedYear] = useState<number | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(() => searchParams.get('category'))
    const [referenceQuery, setReferenceQuery] = useState<string | null>(() => searchParams.get('references'))


    const [sortOrder, setSortOrder] = useState<ProductSortOrder>(null);
    const { province: userProvince, requestLocation } = useUserLocation();

    // Estados de UI
    const [loadingPurchase, setLoadingPurchase] = useState<string | null>(null);
    const [isPreparingSearch, setIsPreparingSearch] = useState(true);
    const debounceTimer = useRef<NodeJS.Timeout | null>(null);
    const activeSearchRequest = useRef<{ abort: () => void } | null>(null);

    // --- EFECTOS ---

    // Efecto #1: Obtener ubicación del usuario al montar el componente
    useEffect(() => {
        requestLocation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    // Efecto #2: Se ejecuta cuando el parámetro de la URL cambia (búsqueda inicial)
    useEffect(() => {
        const searchQuery = decodeURIComponent(search || '');
        setInputValue(searchQuery);
        setIsPreparingSearch(Boolean(searchQuery.trim()));
		setSelectedCategory(searchParams.get('category'))
		setSelectedSubcategory(searchParams.get('subcategory'))
		setSelectedBrand(searchParams.get('brand'))
		setSelectedModel(searchParams.get('model'))
		setSelectedYear(Number(searchParams.get('year')) || null)
		setReferenceQuery(searchParams.get('references'))

        // Volvemos a la página 1 para la nueva búsqueda
        dispatch(setCurrentPage(1));
    }, [search, searchParams, dispatch]);

    useEffect(() => {
        const savedResults = sessionStorage.getItem('storeParamSearchResults');
        if (savedResults) {
            const snapshot = JSON.parse(savedResults);
            const currentUrl = window.location.pathname + window.location.search;
            if (snapshot.sourceUrl !== currentUrl) {
                sessionStorage.removeItem('storeParamSearchResults');
                return;
            }
            setInputValue(snapshot.searchTerm ?? decodeURIComponent(search || ''));
            setSelectedSubcategory(snapshot.selectedSubcategory ?? null);
            setSelectedBrand(snapshot.selectedBrand ?? null);
            setSelectedModel(snapshot.selectedModel ?? null);
            setSelectedYear(snapshot.selectedYear ?? null);
			setSelectedCategory(snapshot.selectedCategory ?? null)
			setReferenceQuery(snapshot.referenceQuery ?? null)
            setSortOrder(snapshot.sortOrder ?? null);
            dispatch(restoreSearchResults(snapshot));
            skipNextFetch.current = true;
            setIsPreparingSearch(false);
            sessionStorage.removeItem('storeParamSearchResults');
            requestAnimationFrame(() => window.scrollTo({ top: snapshot.scrollY ?? 0 }));
        }
    }, [dispatch, search]);

    // Efecto #2: El motor de búsqueda central. Se ejecuta cuando CUALQUIER filtro cambia.
    useEffect(() => {
        let shouldUpdatePreparingState = true;

        if (skipNextFetch.current) {
            skipNextFetch.current = false;
            return;
        }

        setIsPreparingSearch(true);
        // Cancelamos el debounce anterior si existe
        if (debounceTimer.current) clearTimeout(debounceTimer.current);

        // Establecemos un nuevo debounce para evitar llamadas excesivas a la API
        debounceTimer.current = setTimeout(() => {
            activeSearchRequest.current?.abort();
            const request = dispatch(fetchProducts({
                searchTerm: referenceQuery || inputValue.trim(),
                page: currentPage,
                category: selectedCategory,
                sortOrder,
                userProvince: sortOrder === 'proximity' ? userProvince : null,
                subcategory: selectedSubcategory,
                brand: selectedBrand,
                model: selectedModel,
                year: selectedYear,
            }));
            activeSearchRequest.current = request;
            request.finally(() => {
                if (shouldUpdatePreparingState) setIsPreparingSearch(false);
            });

            // Resetear URL a /tienda cuando el input queda vacío
            if (!inputValue.trim() && !selectedCategory && !selectedSubcategory && !selectedBrand && !selectedModel && !selectedYear && !referenceQuery) {
                window.history.replaceState(null, '', '/tienda');
                setIsPreparingSearch(false);
            }
        }, 500);

        // Función de limpieza para cancelar el timer si el componente se desmonta
        return () => {
            shouldUpdatePreparingState = false;
            if (debounceTimer.current) clearTimeout(debounceTimer.current);
            activeSearchRequest.current?.abort();
        };
    }, [dispatch, inputValue, currentPage, sortOrder, userProvince, selectedCategory, selectedSubcategory, selectedBrand, selectedModel, selectedYear, referenceQuery]);


    // --- HANDLERS ---

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            dispatch(setCurrentPage(currentPage + 1));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handlePrevPage = () => {
        if (currentPage > 1) {
            dispatch(setCurrentPage(currentPage - 1));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        const newValue = event.target.value;
        setInputValue(newValue);
        setReferenceQuery(null)
        setSelectedSubcategory(null);
        setSelectedBrand(null);
        setSelectedModel(null);
        setSelectedYear(null);
        dispatch(setCurrentPage(1));
        if (newValue.trim()) {
            window.history.replaceState(null, '', `/tienda/${encodeURIComponent(newValue.trim())}`);
        } else {
            window.history.replaceState(null, '', '/tienda');
        }
    };

    // Al seleccionar un filtro, limpiamos el input de texto para evitar conflictos
    const handleSubcategoryChange = (subcategory: string | null) => {
        setSelectedSubcategory(subcategory);
        setSelectedBrand(null); // Reseteamos filtros dependientes
        setSelectedModel(null);
        setSelectedYear(null);
        setInputValue(''); // Limpiamos el texto
        dispatch(setCurrentPage(1));
    };

    const handleBrandChange = (brand: string | null) => {
        setSelectedBrand(brand);
        setSelectedModel(null); // Reseteamos filtros dependientes
        setSelectedYear(null);
        setInputValue('');
        dispatch(setCurrentPage(1));
    };

    const handleModelChange = (model: string | null) => {
        setSelectedModel(model);
        setInputValue('');
        dispatch(setCurrentPage(1));
    };

    const handleYearChange = (year: number | null) => {
        setSelectedYear(year);
        setInputValue('');
        dispatch(setCurrentPage(1));
    };

    const handleSortOrderChange = (event: ChangeEvent<HTMLSelectElement>) => {
        setSortOrder(parseProductSortOrder(event.target.value));
        dispatch(setCurrentPage(1));
    };

    const handleProductClick = (productId: string) => {
        sessionStorage.setItem('storeParamSearchResults', JSON.stringify({
            sourceUrl: window.location.pathname + window.location.search,
            results: products,
            totalPages,
            currentPage,
            hasCompletedSearch,
            searchTerm: inputValue,
            selectedCategory,
            referenceQuery,
            selectedSubcategory,
            selectedBrand,
            selectedModel,
            selectedYear,
            sortOrder,
            scrollY: window.scrollY,
        }));
        setLoadingPurchase(productId);
    };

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
    };

    const shouldShowFiltersAndSort = products.length > 0 || loadingSearch || isPreparingSearch;
    const showSearchFallback = shouldShowSearchFallback({
        hasCompletedSearch,
        isSearching: loadingSearch || isPreparingSearch,
        resultCount: products.length,
        status: searchStatus,
    });

    const handleSuggestionSelect = (suggestion: string) => {
        setInputValue(suggestion);      // actualiza el input
        dispatch(setCurrentPage(1));    // resetea paginación
        window.history.replaceState(null, '', `/tienda/${encodeURIComponent(suggestion.trim())}`);
        // El useEffect con debounce se encargará de lanzar la búsqueda automáticamente
    };

    return (
        <main className="m-auto max-w-[1170px] mt-80 mobile:mt-[18vw] xl:w-[95%] lg:w-[90%] md:w-[85%] sm:w-[82%]">
            <div className={shouldShowFiltersAndSort ? 'sm:grid sm:grid-cols-custom-filters sm:gap-10 ' : ''}>
                {shouldShowFiltersAndSort && (
                    <div className="mobile:hidden">
                        <Filters
                            onSubcategoryChange={handleSubcategoryChange}
                            onBrandChange={handleBrandChange}
                            onModelChange={handleModelChange}
                            onYearChange={handleYearChange}
                            // Pasamos todos los valores seleccionados para que Filters sea un componente controlado
                            selectedSubcategory={selectedSubcategory}
                            selectedBrand={selectedBrand}
                            selectedModel={selectedModel}
                            selectedYear={selectedYear}
                        />
                    </div>
                )}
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
                            value={inputValue} // Hacemos el SearchBar un componente controlado
                            onChange={handleInputChange}
                            height={'52px'}
                            width={'w-[480px] mobile:w-[80vw]'}
                            borderColor={'#12B1BB'}
                            borderWidth={'2px'}
                            onClear={handleClearSearch} // NUEVO: Función para limpiar la búsqueda
                            onSuggestionSelect={handleSuggestionSelect} // NUEVO: Prop para manejar la selección de sugerencias
                            isLoading={loadingSearch || isPreparingSearch}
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
                                        selectedSubcategory={selectedSubcategory}
                                        selectedBrand={selectedBrand}
                                        selectedModel={selectedModel}
                                        selectedYear={selectedYear}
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
                                        <option value="">Relevancia</option>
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
                    <div className="flex flex-wrap gap-2 mb-4 w-full mobile:px-6">
                        {activeFilters.map((filter) => (
                            <FilterTag
                                key={filter.type}
                                filterName={`${filter.value}`}
                                onRemove={() => removeFilter(filter.type)}
                            />
                        ))}
                    </div>
                    {loadingSearch || isPreparingSearch ? (
                        <div className="flex justify-center my-4">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent border-solid rounded-full animate-spin"></div>
                            <span className="ml-2">Buscando...</span>
                        </div>
                    ) : searchStatus === 'failed' ? (
                        <p className="text-center text-red-500">Error: {error}</p>
                    ) : (
                        <>
                            {products.length > 0 ? (
                                <section className="grid grid-cols-4 tablet:grid-cols-3 mobile:grid-cols-2 gap-x-6 gap-y-8 mobile:gap-x-3 mobile:gap-y-5 items-stretch justify-items-center">
                                    {products.map((product: any) => (
                                        <CardPrice
                                            key={product._id}
                                            title={product.title}
                                            reference={product.mainReference || ''}
                                            description={formatVehicleDescription({ brand: product.brand, model: product.articleModel, year: product.year })}
                                            price={product?.buscorepuestosPrice || 0}
                                            image={product.images?.[0] || '/nodisponible.png'}
                                            handle={() => handleProductClick(product._id)}
                                            id={product._id}
                                            loading={loadingPurchase === product._id}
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
                        products.length > 0 && !loadingSearch && totalPages > 1 && (
                            <div className="pagination-controls flex justify-center items-center gap-4 mt-4 mb-4">
                                <button onClick={handlePrevPage} disabled={currentPage <= 1}>
                                    <ChevronLeftIcon className="w-8 h-8 text-primary-blue hover:text-primary-lila disabled:text-gray-400" />
                                </button>
                                <span>{`Página ${currentPage} de ${totalPages}`}</span>
                                <button onClick={handleNextPage} disabled={currentPage >= totalPages}>
                                    <ChevronRightIcon className="w-8 h-8 text-primary-blue hover:text-primary-lila disabled:text-gray-400" />
                                </button>
                            </div>
                        )}

                </div>
            </div>
        </main>
    );
}
