import { Mail, Phone } from "lucide-react"
import Link from "next/link"

import { Logo } from "@/components/layout/logo"
import { footerColumns, type NavLink } from "@/config/navigation"
import { isPathEnabled, PLAGIARISM_SLUG_FEATURE } from "@/lib/features"
import type { GlobalContent } from "@/lib/api/endpoints/content"

function ContactIcon({ icon }: { icon: NavLink["icon"] | "whatsapp" }) {
  if (icon === "whatsapp") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M20.7 11.8a8.7 8.7 0 0 1-12.9 7.6L3.3 21l1.4-4.4a8.7 8.7 0 1 1 16-4.8Z" />
        <path
          fill="currentColor"
          stroke="none"
          d="M8.5 7.1c.3-.4.9-.4 1.1 0l1 2.2c.1.3 0 .6-.2.8l-.7.8c.6 1.4 1.7 2.5 3.1 3.1l.9-.9c.2-.2.5-.3.8-.2l2.1 1c.4.2.5.5.4.9-.2 1-1 1.6-2 1.6-3.5-.1-7.7-4.2-7.7-7.4 0-.8.4-1.6 1.2-1.9Z"
        />
      </svg>
    )
  }
  if (icon === "phone") {
    return <Phone className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
  }

  if (icon === "email") {
    return <Mail className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
  }

  if (icon === "tiktok") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="currentColor"
        aria-hidden
      >
        <path d="M14.2 3c.4 2.4 1.8 4.1 4.1 4.4v2.8a7 7 0 0 1-4.1-1.3v6.4a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v2.9a2.8 2.8 0 1 0 1.9 2.7V3z" />
      </svg>
    )
  }

  if (icon === "instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden
      >
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  return null
}

export function Footer({ content }: { content: GlobalContent }) {
  const { footer, contacts } = content
  const email = [
    "cs@ngampus.co.id",
    "ngampuscs@gmail.com",
    "csngampus@gmail.com",
  ].includes(contacts.email.trim().toLowerCase())
    ? "support@ngampus.co.id"
    : contacts.email.trim()
  const contactLinks = [
    {
      label: "WhatsApp Ngampus",
      href: `https://wa.me/${contacts.whatsapp}`,
      icon: "whatsapp",
    },
    { label: `Email ${email}`, href: `mailto:${email}`, icon: "email" },
    {
      label: `Telepon +${contacts.whatsapp}`,
      href: `tel:+${contacts.whatsapp}`,
      icon: "phone",
    },
  ] as const
  const socialLinks: NavLink[] = [
    ...(contacts.instagram
      ? [
          {
            label: "Instagram Ngampus",
            href: contacts.instagram,
            icon: "instagram" as const,
          },
        ]
      : []),
    ...(contacts.tiktok
      ? [
          {
            label: "TikTok Ngampus",
            href: contacts.tiktok,
            icon: "tiktok" as const,
          },
        ]
      : []),
  ]
  const shown = (links: NavLink[]) =>
    links.filter((link) => {
      const path = link.href.split(/[?#]/, 1)[0]
      const service = path.startsWith("/cek-plagiarisme/")
        ? PLAGIARISM_SLUG_FEATURE[path.split("/")[2]]
        : undefined
      return (
        isPathEnabled(path, content.features) &&
        (!service || content.features[service])
      )
    })
  const informationPaths = new Set([
    "/blog",
    "/syarat-ketentuan",
    "/kebijakan-privasi",
  ])
  const menuLinks = footer.menuLinks ?? [
    ...footerColumns[0].links,
    ...footer.links,
  ]
  const serviceLinks =
    footer.serviceLinks?.flatMap((link) =>
      link.href === "/cek-plagiarisme"
        ? footerColumns[1].links.filter((service) =>
            service.href.startsWith("/cek-plagiarisme/")
          )
        : [link]
    ) ?? footerColumns[1].links
  const columns: { title: string; links: NavLink[]; body?: string }[] = [
    {
      title: ["menu", "ngampus"].includes(footer.menuTitle.trim().toLowerCase())
        ? "Menu Utama"
        : footer.menuTitle,
      links: shown(
        menuLinks.filter((link) => !informationPaths.has(link.href))
      ),
    },
    {
      title:
        footer.servicesTitle === "LAYANAN" ? "Layanan" : footer.servicesTitle,
      links: shown(serviceLinks),
    },
    {
      title: "Informasi",
      links: shown(menuLinks.filter((link) => informationPaths.has(link.href))),
    },
    ...(footer.extraSections ?? []).map((section) => ({
      title: section.title,
      links: section.kind === "links" ? shown(section.links) : [],
      body: section.kind === "text" ? section.body.trim() : undefined,
    })),
  ]

  return (
    <footer id="kontak" className="bg-white text-plum-900">
      <div className="mx-auto max-w-[1280px] px-5 pt-14 sm:px-8 lg:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 md:gap-x-10 lg:grid-cols-[1fr_1.15fr_1fr_1.3fr]">
          {columns.map(
            (column, index) =>
              (column.body || column.links.length > 0) && (
                <div key={index} className="flex min-w-0 flex-col gap-5">
                  <h2 className="text-lg font-semibold tracking-[-0.02em]">
                    {column.title.toUpperCase()}
                  </h2>
                  {column.body && (
                    <p className="text-sm leading-6 wrap-break-word whitespace-pre-line text-subtle">
                      {column.body}
                    </p>
                  )}
                  {column.links.length > 0 && (
                    <ul className="flex flex-col gap-4">
                      {column.links.map((link, i) => {
                        const external = link.href.startsWith("http")
                        return (
                          <li key={i}>
                            <Link
                              href={link.href}
                              target={external ? "_blank" : undefined}
                              rel={external ? "noopener noreferrer" : undefined}
                              className="rounded-sm text-sm leading-6 tracking-[-0.02em] wrap-break-word text-subtle hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:text-base"
                            >
                              {link.label}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              )
          )}
          <div className="col-span-2 flex min-w-0 flex-col gap-7 md:col-span-3 lg:col-span-1">
            {[
              {
                title:
                  footer.contactsTitle === "KONTAK KAMI"
                    ? "Kontak"
                    : footer.contactsTitle,
                links: contactLinks,
              },
              { title: "Ikuti Kami", links: socialLinks },
            ].map(
              (group) =>
                group.links.length > 0 && (
                  <div key={group.title} className="flex flex-col gap-4">
                    <h2 className="text-lg font-semibold tracking-[-0.02em]">
                      {group.title.toUpperCase()}
                    </h2>
                    <ul className="flex flex-wrap gap-3">
                      {group.links.map((link) => {
                        const external = link.href.startsWith("http")
                        return (
                          <li key={link.label}>
                            <Link
                              href={link.href}
                              target={external ? "_blank" : undefined}
                              rel={external ? "noopener noreferrer" : undefined}
                              aria-label={link.label}
                              title={link.label}
                              className="flex size-11 items-center justify-center rounded-[8px] bg-primary text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                            >
                              <ContactIcon icon={link.icon} />
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
            )}
            {contacts.supportHours && (
              <p className="text-sm text-subtle">{contacts.supportHours}</p>
            )}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-5 border-t border-line py-8 md:flex-row md:items-center md:justify-between md:gap-10">
          <div className="flex max-w-md flex-col gap-4">
            <Logo className="h-8 max-w-full" />
            <p className="text-sm leading-6 text-subtle">
              {footer.description.replace(
                /\b(?:plagiasi\s+)?(?:turnitin|plagiarisme)\b/gi,
                "similarity"
              )}
            </p>
          </div>
          <p className="text-sm leading-6 text-subtle">
            Copyright 2026 © Ngampus. All Rights Reserved
          </p>
        </div>
      </div>
    </footer>
  )
}
