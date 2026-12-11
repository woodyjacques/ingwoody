import { createBrowserRouter, Navigate, Outlet, ScrollRestoration } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { ErrorPage } from '../pages/public/ErrorPage';
import { Landing } from '../pages/public/Landing';
import { Login } from '../pages/public/Login';
import { RegisterChoice, RegisterJunior, RegisterCompany } from '../pages/public/Register';
import { VerifyEmail } from '../pages/public/VerifyEmail';
import { ForgotPassword, ResetPassword } from '../pages/public/Password';
import { PublicProfile } from '../pages/public/PublicProfile';
import { ContactRespond } from '../pages/public/ContactRespond';
import { Terms, Privacy } from '../pages/public/Legal';
import { Jobs, JobPage } from '../pages/public/Jobs';
import { JuniorApplications } from '../pages/junior/JuniorApplications';
import { CompanyJobs, CompanyJobApplications } from '../pages/empresa/CompanyJobs';
import { AdminJobs } from '../pages/admin/AdminJobs';
import { JuniorLayout } from '../pages/junior/JuniorLayout';
import { JuniorHome } from '../pages/junior/JuniorHome';
import { JuniorProfilePage } from '../pages/junior/JuniorProfile';
import { JuniorExam } from '../pages/junior/JuniorExam';
import { JuniorContacts } from '../pages/junior/JuniorContacts';
import { AccountPage } from '../pages/Account';
import { CompanyLayout } from '../pages/empresa/CompanyLayout';
import { CompanyHome } from '../pages/empresa/CompanyHome';
import { CompanySearch } from '../pages/empresa/CompanySearch';
import { CompanyCredits, JuniorCredits } from '../pages/empresa/CompanyCredits';
import { CompanyContacts } from '../pages/empresa/CompanyContacts';
import { CompanySaved } from '../pages/empresa/CompanySaved';
import { CompanyProfile } from '../pages/empresa/CompanyProfile';
import { AdminLayout } from '../pages/admin/AdminLayout';
import { AdminHome } from '../pages/admin/AdminHome';
import { AdminJuniors, AdminJuniorDetail } from '../pages/admin/AdminJuniors';
import { AdminCompanies } from '../pages/admin/AdminCompanies';
import { AdminExams, AdminExamDetail } from '../pages/admin/AdminExams';
import { AdminOrders } from '../pages/admin/AdminOrders';
import { AdminContacts } from '../pages/admin/AdminContacts';
import { AdminSettings } from '../pages/admin/AdminSettings';
import { MetaPageView } from '../components/MetaPageView';

function Root() {
  return (
    <>
      <ScrollRestoration />
      <MetaPageView />
      <Outlet />
    </>
  );
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <ErrorPage />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: '/', element: <Landing /> },
          { path: '/entrar', element: <Login /> },
          { path: '/registro', element: <RegisterChoice /> },
          { path: '/registro/junior', element: <RegisterJunior /> },
          { path: '/registro/empresa', element: <RegisterCompany /> },
          { path: '/verificar', element: <VerifyEmail /> },
          { path: '/recuperar', element: <ForgotPassword /> },
          { path: '/restablecer', element: <ResetPassword /> },
          { path: '/vacantes', element: <Jobs /> },
          { path: '/vacantes/:slug', element: <JobPage /> },
          { path: '/u/:slug', element: <PublicProfile /> },
          { path: '/contactos/:token', element: <ContactRespond /> },
          { path: '/terminos', element: <Terms /> },
          { path: '/privacidad', element: <Privacy /> },
        ],
      },
      {
        element: <ProtectedRoute roles={['junior']} />,
        children: [
          {
            path: '/junior',
            element: <JuniorLayout />,
            children: [
              { index: true, element: <JuniorHome /> },
              { path: 'perfil', element: <JuniorProfilePage /> },
              { path: 'examen', element: <JuniorExam /> },
              { path: 'contactos', element: <JuniorContacts /> },
              { path: 'postulaciones', element: <JuniorApplications /> },
              { path: 'creditos', element: <JuniorCredits /> },
              { path: 'cuenta', element: <AccountPage /> },
            ],
          },
        ],
      },
      {
        element: <ProtectedRoute roles={['company']} />,
        children: [
          {
            path: '/empresa',
            element: <CompanyLayout />,
            children: [
              { index: true, element: <CompanyHome /> },
              { path: 'buscar', element: <CompanySearch /> },
              { path: 'creditos', element: <CompanyCredits /> },
              { path: 'contactos', element: <CompanyContacts /> },
              { path: 'guardados', element: <CompanySaved /> },
              { path: 'vacantes', element: <CompanyJobs /> },
              { path: 'vacantes/:id', element: <CompanyJobApplications /> },
              { path: 'perfil', element: <CompanyProfile /> },
              { path: 'cuenta', element: <AccountPage /> },
            ],
          },
        ],
      },
      {
        element: <ProtectedRoute roles={['admin']} />,
        children: [
          {
            path: '/admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminHome /> },
              { path: 'juniors', element: <AdminJuniors /> },
              { path: 'juniors/:id', element: <AdminJuniorDetail /> },
              { path: 'empresas', element: <AdminCompanies /> },
              { path: 'vacantes', element: <AdminJobs /> },
              { path: 'examenes', element: <AdminExams /> },
              { path: 'examenes/:id', element: <AdminExamDetail /> },
              { path: 'pagos', element: <AdminOrders /> },
              { path: 'contactos', element: <AdminContacts /> },
              { path: 'configuracion', element: <AdminSettings /> },
              { path: 'cuenta', element: <AccountPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
