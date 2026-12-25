import React, { useEffect, useState, useRef } from "react";
import PrivacyPolicyModal from "./PrivacyPolicyModal";
import "./Contact.css";
import { useTranslation } from "react-i18next";
import SectionIcon from '../sectionIcon/SectionIcon';
import SectionTitle from "../sectionTitle/SectionTitle";
import { MAX_EMAIL_LENGTH, isValidEmail } from "../../leads/email";
import { submitLead } from "../../leads/leadApi";
import { recordVisit } from "../../analytics/visit";
import { submitErrorMessage } from "../leadQualifier/PhoneStep";
import {
    FaEnvelope,
    FaFacebookF,
    FaGithub,
    FaInstagram,
    FaLinkedin,
    FaPaperPlane,
} from "react-icons/fa";

import contactIcon from "../../assets/icons/contact/contact.webp";
import contactGlow from "../../assets/icons/contact/contact_glow.webp";

const ICON_NODES = [
    { id: 0, x: "25%", y: "15%" },
    { id: 1, x: "75%", y: "15%" },
    { id: 2, x: "12%", y: "45%" },
    { id: 3, x: "50%", y: "38%" },
    { id: 4, x: "88%", y: "45%" },
    { id: 5, x: "30%", y: "75%" },
    { id: 6, x: "50%", y: "90%" },
    { id: 7, x: "70%", y: "75%" },
];

const MAX_MESSAGE_LENGTH = 4000;
const EMPTY_FORM = { name: "", email: "", message: "" };
const UNTOUCHED = { name: false, email: false, message: false };
const ALL_TOUCHED = { name: true, email: true, message: true };

let draft = EMPTY_FORM;

function addStarter(message, template, starters) {
    const isUntouched = !message.trim() || starters.some((starter) => starter.template === message);
    if (isUntouched) return template;
    const extended = `${message.trimEnd()}\n\n${template}`;
    return message.includes(template) || extended.length > MAX_MESSAGE_LENGTH ? message : extended;
}

function Field({ as: Control = "input", name, label, error, ...controlProps }) {
    const errorId = `err-${name}`;
    return (
        <label className={error ? "field has-error" : "field"}>
            <span className="field-label">{label}</span>
            <Control
                name={name}
                aria-required="true"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                {...controlProps}
            />
            {error && (
                <span id={errorId} className="error-text" role="alert">
                    {error}
                </span>
            )}
        </label>
    );
}

export default function Contact() {
    const { t, i18n } = useTranslation();
    const messageRef = useRef(null);
    const [form, setForm] = useState(draft);
    const [touched, setTouched] = useState(UNTOUCHED);
    const [status, setStatus] = useState({ loading: false, ok: null, text: "" });
    const [showPrivacy, setShowPrivacy] = useState(false);

    useEffect(() => {
        draft = form;
    }, [form]);

    const validate = (values) => {
        const errors = {};
        if (!values.name.trim()) errors.name = t("contact.errors.name");
        if (!values.email.trim()) errors.email = t("contact.errors.emailRequired");
        else if (!isValidEmail(values.email.trim())) errors.email = t("contact.errors.emailInvalid");
        if (!values.message.trim()) errors.message = t("contact.errors.message");
        return errors;
    };

    const errors = validate(form);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        recordVisit("form", { lastField: name });
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched((prev) => ({ ...prev, [name]: true }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched(ALL_TOUCHED);

        const [firstInvalid] = Object.keys(errors);
        if (firstInvalid) {
            recordVisit("form", { errors: Object.keys(errors) });
            setStatus({ loading: false, ok: false, text: t("contact.errors.fillAll") });
            e.currentTarget.elements[firstInvalid].focus();
            return;
        }

        setStatus({ loading: true, ok: null, text: "" });

        try {
            await submitLead({
                name: form.name.trim(),
                email: form.email.trim(),
                message: form.message.trim(),
                source: 'contact',
                page: window.location.pathname,
                lang: i18n.language,
            });
            recordVisit("form", { sent: true });
            setStatus({ loading: false, ok: true, text: t("contact.status.ok") });
            draft = EMPTY_FORM;
            setForm(EMPTY_FORM);
            setTouched(UNTOUCHED);
        } catch (error) {
            recordVisit("form", { failed: true });
            setStatus({ loading: false, ok: false, text: submitErrorMessage(error, t) });
        }
    };

    const fieldProps = (name) => ({
        name,
        value: form[name],
        error: touched[name] && errors[name],
        onChange: handleChange,
        onBlur: handleBlur,
    });

    const starters = t("contact.starters.items", { returnObjects: true, defaultValue: [] });

    const applyStarter = (template) => {
        setForm((prev) => ({ ...prev, message: addStarter(prev.message, template, starters) }));
        recordVisit("form", { lastField: "message" });
        setTimeout(() => {
            const el = messageRef.current;
            if (el) {
                el.focus();
                el.setSelectionRange(el.value.length, el.value.length);
            }
        }, 0);
    };

    return (
        <>
            <section className="contact-section" id="contact">

                {/* Header */}
                <header className="contact-header">
                    <SectionIcon
                        className="ct-icon"
                        nodes={ICON_NODES}
                        icon={contactIcon}
                        glow={contactGlow}
                    />

                    <div className="sec-head-area">
                        <SectionTitle
                            num="07"
                            title={t("contact.title")}
                            sub={t("contact.sub")}
                        />
                    </div>
                </header>

                {/* Grid: formularz + sidebar */}
                <div className="contact-grid">

                    {/* Formularz */}
                    <div className="contact-card">
                        <form className="contact-form" onSubmit={handleSubmit} noValidate>

                            <p className="contact-form__required">{t("contact.requiredNote")}</p>

                            <Field
                                {...fieldProps("name")}
                                label={t("contact.fields.name")}
                                autoComplete="name"
                                maxLength={60}
                                placeholder={`// ${t("contact.fields.phName")}`}
                            />

                            <Field
                                {...fieldProps("email")}
                                label={t("contact.fields.email")}
                                type="email"
                                autoComplete="email"
                                maxLength={MAX_EMAIL_LENGTH}
                                placeholder={`// ${t("contact.fields.phEmail")}`}
                            />

                            {Array.isArray(starters) && starters.length > 0 && (
                                <div
                                    className="msg-starters"
                                    role="group"
                                    aria-label={t("contact.starters.aria")}
                                >
                                    <span className="msg-starters__label">
                                        {t("contact.starters.label")}
                                    </span>
                                    <div className="msg-starters__chips">
                                        {starters.map((s, i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                className="msg-starter"
                                                onClick={() => applyStarter(s.template)}
                                            >
                                                {s.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <Field
                                {...fieldProps("message")}
                                as="textarea"
                                ref={messageRef}
                                label={t("contact.fields.message")}
                                maxLength={MAX_MESSAGE_LENGTH}
                                rows="6"
                                placeholder={`// ${t("contact.fields.phMessage")}`}
                            />

                            <div className="contact-send">
                                <button type="submit" disabled={status.loading}>
                                    <FaPaperPlane />
                                    {status.loading
                                        ? t("contact.buttons.sending")
                                        : t("contact.buttons.send")}
                                </button>

                                <p className="privacy-note">
                                    {t("contact.privacyNote.text")}{" "}
                                    <button
                                        type="button"
                                        className="privacy-note__link"
                                        onClick={() => setShowPrivacy(true)}
                                    >
                                        {t("contact.privacyNote.link")}
                                    </button>
                                    .
                                </p>
                            </div>

                        </form>

                        {status.text && (
                            <div
                                className={`form-status ${status.ok ? "ok" : "error"}`}
                                role="status"
                                aria-live="polite"
                            >
                                {status.text}
                            </div>
                        )}
                    </div>

                    {/* Sidebar - kanały kontaktu */}
                    <aside className="contact-side">

                        {/* Email - klikalny link */}
                        <a
                            href="mailto:kontakt@shellty.pl"
                            className="ct-channel"
                        >
                            <span className="corner tl" />
                            <span className="corner br" />
                            <span className="ct-channel__icon">
                                <FaEnvelope />
                            </span>
                            <div className="ct-channel__body">
                                <h4>{t("contact.or")}</h4>
                                <span className="ct-channel__value">kontakt@shellty.pl</span>
                            </div>
                        </a>

                        {/* GitHub + LinkedIn - działające linki */}
                        <div className="ct-socials-row">
                            <a
                                href="https://github.com/Shellty-IT"
                                className="ct-channel ct-channel--social"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="GitHub"
                            >
                                <span className="ct-channel__icon">
                                    <FaGithub />
                                </span>
                                <span className="ct-channel__label">GitHub</span>
                            </a>
                            <a
                                href="https://www.linkedin.com/in/tomasz-skorupski-shellty/"
                                className="ct-channel ct-channel--social"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="LinkedIn"
                            >
                                <span className="ct-channel__icon">
                                    <FaLinkedin />
                                </span>
                                <span className="ct-channel__label">LinkedIn</span>
                            </a>
                        </div>

                        <div className="ct-socials-row">
                            <a
                                href="https://www.instagram.com/skorupski.tomek/"
                                className="ct-channel ct-channel--social"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Instagram"
                            >
                                <span className="ct-channel__icon">
                                    <FaInstagram />
                                </span>
                                <span className="ct-channel__label">Instagram</span>
                            </a>
                            <a
                                href="https://www.facebook.com/profile.php?id=61591840655522"
                                className="ct-channel ct-channel--social"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Facebook"
                            >
                                <span className="ct-channel__icon">
                                    <FaFacebookF />
                                </span>
                                <span className="ct-channel__label">Facebook</span>
                            </a>
                        </div>

                    </aside>
                </div>

            </section>

            {showPrivacy && (
                <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />
            )}
        </>
    );
}
