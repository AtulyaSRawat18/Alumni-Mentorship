import { Link } from 'react-router-dom';
import { Button, Card } from '../components/ui';
function ErrorPage({ code, title, message }) { return <div className="error-page"><Card><span className="error-page__code">{code}</span><h1>{title}</h1><p>{message}</p><Link to="/dashboard"><Button>Back to dashboard</Button></Link></Card></div>; }
export const NotFoundPage = () => <ErrorPage code="404" title="This page took a wrong turn" message="The page you’re looking for doesn’t exist or has moved." />;
export const UnauthorizedPage = () => <ErrorPage code="403" title="This space isn’t available" message="Your account doesn’t have permission to view this page." />;
