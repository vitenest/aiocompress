import { useLocation, Navigate } from 'react-router-dom';
import { SeoToolPage } from './SeoToolPage';
import { getSeoPageData } from '../data/seoData';

export default function DynamicSeoPage() {
  const location = useLocation();
  const data = getSeoPageData(location.pathname);

  if (!data) {
    return <Navigate to="/404" replace />;
  }

  return <SeoToolPage data={data} />;
}
