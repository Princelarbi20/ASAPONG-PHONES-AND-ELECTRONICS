
import React from 'react'
import OurPolicy from '../../component/OurPolicy'
import DestopCategrory from '@/component/DestopCategrory'
import NewArrivals from './NewArrivals'
import BestSellers from './BestSellers'
import ProductList from '../../component/ProductList'
import PosterDisplay from '@/component/PosterDisplay'
import LazySection from '@/component/LazySection'
import Footer from '@/component/Footer'

const LandingPage = () => {
  return (
    <div className="w-full">

      {/* Hero Poster */}
      <div className="mb-10">
        <PosterDisplay category="all" />
      </div>

      {/* Homepage Sections */}
      <div className="px-2 space-y-10">

        <DestopCategrory />

        <NewArrivals />

        <LazySection minHeight={220}><PosterDisplay category="Television" /></LazySection>


        <LazySection><ProductList category="phones" linkTo="/phones" /></LazySection>

        <LazySection><BestSellers /></LazySection>

        <LazySection minHeight={220}><PosterDisplay category="Speakers" /></LazySection>

        <LazySection><ProductList category="fridge" linkTo="/fridge" /></LazySection>

        <LazySection minHeight={220}><PosterDisplay category="Accessories" /></LazySection>

        <LazySection><ProductList category="Washing Machines" linkTo="/washing-machines" /></LazySection>

        <LazySection minHeight={220}><PosterDisplay category="Washing Machines" /></LazySection>

        <LazySection><ProductList category="laptops" linkTo="/laptops" /></LazySection>

        <LazySection><ProductList category="television" linkTo="/television" /></LazySection>

        <LazySection><ProductList category="Accessories" linkTo="/accessories" /></LazySection>

        <LazySection><ProductList category="Speakers" linkTo="/speakers" /></LazySection>

        <OurPolicy />

      </div>

      {/* Footer */}
      <Footer />

    </div>
  )
}

export default LandingPage
