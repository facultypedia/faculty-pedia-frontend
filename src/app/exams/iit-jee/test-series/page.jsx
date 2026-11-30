import Banner from '@/components/Common/Banner'
import AllTestSeries from '@/components/Exams/IIT-JEE/AllTestSeries'
import React from 'react'

export const metadata = { title: "IIT JEE Test Series" }

const page = () => {
  return (
    <div>
      <Banner url="/images/placeholders/card-16x9.svg" title="IIT JEE Test Series" subtitle="Prepare for IIT JEE with our comprehensive test series." />
      <AllTestSeries exam="IIT-JEE" />
    </div>
  )
}

export default page