import React, { useEffect, useState, useRef } from "react";
import PrivacyPolicyModal from "./PrivacyPolicyModal";
import "./Contact.css";
import { useTranslation } from "react-i18next";
import SectionTitle from "../sectionTitle/SectionTitle";
import { MAX_EMAIL_LENGTH, isValidEmail } from "../../leads/email";
import { submitLead } from "../../leads/leadApi";
import { recordVisit } from "../../analytics/visit";
import { submitErrorKey } from "../leadQualifier/PhoneStep";
import { FiMail } from "react-icons/fi";
import SocialPlanets from "./SocialPlanets";
import ContactEnvelope from "./ContactEnvelope";
import SendButton from "./SendButton";

const MAX_MESSAGE_LENGTH = 4000;
const CONTACT_EMAIL = "kontakt@shellty.pl";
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

function Field({ as: Control = "input", name, label, error, required = true, ...controlProps }) {
    const errorId = `err-${name}`;
    const id = `contact-${name}`;
    return (
        <div className={error ? "field has-error" : "field"}>
            <label htmlFor={id} className="field-label">{label}</label>
            <Control
                id={id}
                name={name}
                aria-required={required}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                {...controlProps}
            />
            {error && (
                <span id={errorId} className="error-text" role="alert">
                    {error}
                </span>
            )}
        </div>
    );
}

export default function Contact({ formEnabled = true, initialMessage = "" }) {
    const { t, i18n } = useTranslation();
    const messageRef = useRef(null);
    const prefilledMessage = useRef(initialMessage);
    const [form, setForm] = useState(() => draft.message ? draft : { ...draft, message: initialMessage });
    const [touched, setTouched] = useState(UNTOUCHED);
    const [status, setStatus] = useState({});
    const [showPrivacy, setShowPrivacy] = useState(false);

    useEffect(() => {
        draft = form.message === prefilledMessage.current && prefilledMessage.current
            ? { ...form, message: "" }
            : form;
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
    const statusKey = status.validation
        ? Object.keys(errors).length > 0 && "contact.errors.fillAll"
        : status.key;

    const clearStatusOnEdit = () => {
        if (status.key && !status.loading) setStatus({});
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        clearStatusOnEdit();
        setForm((prev) => ({ ...prev, [name]: value }));
        recordVisit("form", { lastField: name });
    };

    const handleBlur = (e) => {
        const { name } = e.target;
        setTouched((prev) => ({ ...prev, [name]: true }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (status.loading) return;
        setTouched(ALL_TOUCHED);

        const [firstInvalid] = Object.keys(errors);
        if (firstInvalid) {
            recordVisit("form", { errors: Object.keys(errors) });
            setStatus({ validation: true });
            e.currentTarget.elements[firstInvalid].focus();
            return;
        }

        setStatus({ loading: true });
        const submittedDraft = draft;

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
            setStatus({ ok: true, key: "contact.status.ok" });
            if (draft === submittedDraft) draft = EMPTY_FORM;
            setForm(EMPTY_FORM);
            setTouched(UNTOUCHED);
        } catch (error) {
            recordVisit("form", { failed: true });
            setStatus({ key: submitErrorKey(error) });
        }
    };

    const fieldProps = (name) => ({
        name,
        value: form[name],
        readOnly: status.loading,
        error: touched[name] && errors[name],
        onChange: handleChange,
        onBlur: handleBlur,
    });

    const templates = t("contact.starters.items", { returnObjects: true, defaultValue: [] });
    const starters = initialMessage
        ? [{ label: t("contact.similar"), template: initialMessage }, ...templates]
        : templates;

    const applyStarter = (template) => {
        clearStatusOnEdit();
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

    const copyMessage = async () => {
        try {
            await navigator.clipboard.writeText(form.message);
            setStatus({ ok: true, key: "contact.status.copied" });
        } catch {
            messageRef.current?.focus();
            messageRef.current?.select();
            setStatus({ key: "contact.status.copyFailed" });
        }
    };

    return (
        <>
            <section className="contact-section" id="contact">

                {/* Header */}
                <header className="contact-header">
                    <ContactEnvelope />

                    <div className="sec-head-area">
                        <SectionTitle
                            num="07"
                            title={t(formEnabled ? "contact.title" : "contact.emailTitle")}
                            sub={t("contact.sub")}
                        />
                    </div>
                </header>

                {/* Grid: formularz + sidebar */}
                <div className="contact-grid">

                    <div className="contact-main">
                        <a href={`mailto:${CONTACT_EMAIL}`} className="ct-channel">
                            <span className="ct-channel__label">{t("contact.or")}</span>
                            <span className="ct-channel__value">
                                <FiMail aria-hidden="true" /> {CONTACT_EMAIL}
                            </span>
                        </a>

                        {/* Formularz */}
                        <div className="contact-card">
                            {formEnabled ? <form className="contact-form" onSubmit={handleSubmit} aria-busy={Boolean(status.loading)} noValidate>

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
                                                    disabled={status.loading}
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
                                    <SendButton sending={status.loading} sent={status.ok}>
                                        {status.loading
                                            ? t("contact.buttons.sending")
                                            : t("contact.buttons.send")}
                                    </SendButton>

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

                            </form> : (
                                <div className="contact-form">
                                    <p className="contact-form__required">{t("contact.emailFallback")}</p>
                                    <Field
                                        as="textarea"
                                        ref={messageRef}
                                        name="message"
                                        label={t("contact.fields.message")}
                                        required={false}
                                        maxLength={MAX_MESSAGE_LENGTH}
                                        rows="5"
                                        value={form.message}
                                        onChange={handleChange}
                                    />
                                    <button
                                        type="button"
                                        className="msg-starter contact-copy"
                                        disabled={!form.message.trim()}
                                        onClick={copyMessage}
                                    >
                                        {t("contact.buttons.copy")}
                                    </button>
                                </div>
                            )}

                            <div
                                className={statusKey ? `form-status ${status.ok ? "ok" : "error"}` : undefined}
                                role="status"
                            >
                                {statusKey && t(statusKey)}
                            </div>
                        </div>
                    </div>

                    <aside className="contact-side">
                        <SocialPlanets />
                    </aside>
                </div>

            </section>

            {showPrivacy && (
                <PrivacyPolicyModal onClose={() => setShowPrivacy(false)} />
            )}
        </>
    );
}
