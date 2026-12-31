import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import Header from '../../components/Header/Header';
import Sidebar from '../../components/Sidebar/Sidebar';
import Footer from '../../components/Footer/Footer';
import { useActiveUserSync } from './hooks/useActiveUserSync.js';

import './MainLayout.css';

const MODAL_SELECTOR = [
    '[aria-modal="true"]',
    '.view-event-modal-backdrop',
    '.add-event-overlay',
    '.add-admin-overlay',
    '.history-backdrop',
    '.download-attendance-overlay',
    '.users-modal-overlay',
    '.pdf-lightbox-overlay',
].join(', ');

function MainLayout() {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();
    useActiveUserSync();

    useEffect(() => {
        setIsSidebarOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!isSidebarOpen || typeof document === 'undefined') {
            return undefined;
        }

        if (document.querySelector(MODAL_SELECTOR)) {
            setIsSidebarOpen(false);
            return undefined;
        }

        const observer = new MutationObserver(() => {
            if (document.querySelector(MODAL_SELECTOR)) {
                setIsSidebarOpen(false);
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
        return () => observer.disconnect();
    }, [isSidebarOpen]);

    return (
        <div className={`main-layout ${isSidebarOpen ? 'sidebar-is-open' : ''}`}>
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            {isSidebarOpen && (
                <div
                    className="sidebar-backdrop"
                    aria-hidden="true"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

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
