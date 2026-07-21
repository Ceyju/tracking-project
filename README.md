# Delivery Dispatch & Tracking System

**V1.0 notes**

*Commissioned project / personal take on a delivery operations platform.*

A real-time delivery dispatch and tracking system for managing field field managers. Built for operations teams to dispatch deliveries, track field managers via GPS, collect proof-of-delivery, and provide customers with status visibility.

**V2.0 notes**

Added heavy inspiration from game design of Dispatch, updated the UI and the UX. 

## Tech Stack

Laravel 12 · React 18 (Inertia.js) · Tailwind CSS · SQL Server · Leaflet

## Features

- **Delivery lifecycle management** — Full status workflow: draft → offered → accepted → picked up → in transit → delivered / failed / cancelled
- **Rider offer/accept workflow** — Dispatchers assign deliveries via offers; field managers accept or reject through the mobile API
- **Real-time GPS tracking** — Live rider positions displayed on an interactive Leaflet map
- **Proof-of-delivery** — Photo and recipient signature upload, geotagged and stored with each delivery
- **Public tracking page** — End customers can look up delivery status by tracking number
- **Audit trail** — Every status change and action is logged with timestamps and source identification
- **Reports** — In-app summary, CSV export, and PDF download (DomPDF, branded)
- **Operational settings** — Configurable office location, map tile source, polling intervals, stale/offline thresholds
- **Workflow simulator** — Built-in tool to step through the entire delivery lifecycle for testing and demos

## Upcoming

- **Companion mobile app** for field managers (accepting offers, streaming GPS, capturing proof-of-delivery on the go)
g