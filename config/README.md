# Travel Companion Config

This directory contains small, project-local configuration files for travel retrieval behavior.

## Active Retrieval Config

- `retrieval.json`: Retrieval tuning for source trust weights, freshness windows, and search result limits.
- `source-domains.json`: Priority source categories and trust boosts for travel evidence. These boosts improve ranking but must never restrict open discovery.
- `city-source-overrides.json`: Optional per-city seed hints for trusted local sources and scam-check queries. These hints are starting points only; unknown cities should use dynamic source discovery.

## Pending Review

- `config.json`: Leave untouched for now. It is tracked historical/project configuration and needs a separate decision before changing whether it is runtime-owned, reference-only, or removable.
