import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useTranslation } from "react-i18next";

import Navbar from "./components/navbar/Navbar";
import Home from "./components/home/Home";
import CloudBackground from "./background/CloudBackground";
import SeoManager from "./seo/SeoManager";
import ScrollReset from "./components/scrollReset/ScrollReset";
import LeadFunnel from "./components/leadFunnel/LeadFunnel";
import VisitTracker from "./analytics/VisitTracker";

import './App.css';

const About       = lazy(() => import(/* webpackPrefetch: true */ "./components/about/About"));
const Services    = lazy(() => import(/* webpackPrefetch: true */ "./components/services/Services"));
const Experience  = lazy(() => import(/* webpackPrefetch: true */ "./components/experience/Experience"));
const Skills      = lazy(() => import(/* webpackPrefetch: true */ "./components/skills/Skills"));
const Portfolio   = lazy(() => import(/* webpackPrefetch: true */ "./components/portfolio/Portfolio"));
const ProjectPage = lazy(() => import(/* webpackPrefetch: true */ "./components/portfolio/ProjectPage"));
const Contact     = lazy(() => import(/* webpackPrefetch: true */ "./components/contact/Contact"));
const NotFound    = lazy(() => import("./components/notFound/NotFound"));
const CustomCursor = lazy(() => import("./components/customCursor/CustomCursor"));

const LEAD_FUNNEL_ENABLED = Boolean(process.env.REACT_APP_LEAD_API_URL?.trim());
const CHAT_ENABLED = Boolean(process.env.REACT_APP_TURNSTILE_SITEKEY?.trim());

function App() {
    const { t } = useTranslation();
    const page = (
        <main id="main-content" className="main-content" tabIndex={-1}>
            <Suspense fallback={null}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/services" element={<Services />} />
                    <Route path="/experience" element={<Experience />} />
                    <Route path="/skills" element={<Skills />} />
                    <Route path="/portfolio" element={<Portfolio />} />
                    <Route path="/portfolio/:slug" element={<ProjectPage />} />
                    <Route path="/contact" element={<Contact formEnabled={LEAD_FUNNEL_ENABLED} />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
                <ScrollReset />
            </Suspense>
        </main>
    );

    return (
        <Router>
            <a href="#main-content" className="skip-link">{t("nav.skipToContent")}</a>

            <SeoManager />
            <VisitTracker />
            <CloudBackground />

            <Suspense fallback={null}>
                <CustomCursor />
            </Suspense>

            <Navbar />
            {LEAD_FUNNEL_ENABLED ? <LeadFunnel chatEnabled={CHAT_ENABLED}>{page}</LeadFunnel> : page}
        </Router>
    );
}

export default App;
