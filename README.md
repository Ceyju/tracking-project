# Delivery Dispatch & Tracking System

**V1.0 notes**

*Commissioned project / personal take on a delivery operations platform.*

A real-time delivery dispatch and tracking system for managing field managers. Built for operations teams to dispatch deliveries, track field managers via GPS, collect proof-of-delivery, and provide customers with status visibility.

**V2.0 notes**

Added heavy inspiration from game design of Dispatch, updated the UI and the UX.

**V2.0.5 notes**

Added mobile development. Starter development on mobile still in testing phase, auth is closed for now. Modified temporarily the account verification. Removed the email verification, retained admin approval for verification instead.  

## Tech Stack

Laravel 12 · React 18 (Inertia.js) · Tailwind CSS · SQL Server · Leaflet

## Features

- **Delivery lifecycle management** — Full status workflow: draft → offered → accepted → picked up → in transit → delivered / failed / cancelled
- **Field manager offer/accept workflow** — Dispatchers assign deliveries via offers; field managers accept or reject through the mobile API
- **Real-time GPS tracking** — Live field manager positions displayed on an interactive Leaflet map
- **Proof-of-delivery** — Photo and recipient signature upload, geotagged and stored with each delivery
- **Public tracking page** — End customers can look up delivery status by tracking number
- **Audit trail** — Every status change and action is logged with timestamps and source identification
- **Reports** — In-app summary, CSV export, and PDF download (DomPDF, branded)
- **Operational settings** — Configurable office location, map tile source, polling intervals, stale/offline thresholds
- **Workflow simulator** — Built-in tool to step through the entire delivery lifecycle for testing and demos

## Mobile companion

The Expo/React Native application lives in [`mobile/`](mobile/README.md). It supports Android and iOS registration, approval-gated login, work-time and location tracking, ordered client queues, delivery/interview workflows, touch signatures, and irreversible camera evidence.
