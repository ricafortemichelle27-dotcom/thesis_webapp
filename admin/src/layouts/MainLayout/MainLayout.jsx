import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import Header from '../../components/Header/Header';
import Sidebar from '../../components/Sidebar/Sidebar';
import Footer from '../../components/Footer/Footer';
import { useActiveUserSync } from './hooks/useActiveUserSync.js';

import './MainLayout.css';

function MainLayout() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();
    useActiveUserSync();

    return (
        <div className={`main-layout ${isSidebarOpen ? 'sidebar-is-open' : ''}`}>
            <Sidebar isOpen={isSidebarOpen} />

            <div className="main-area">
                <Header onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />

                <main className='page-content'>
                    <div key={location.pathname} className="admin-page-transition">
                        <Outlet />
                    </div>
                </main>

                <Footer />
            </div>
        </div>
    );
}

export default MainLayout;
