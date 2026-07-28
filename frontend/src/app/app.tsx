import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from '../features/home/home-page';

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
