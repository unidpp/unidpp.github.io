---
layout: ../../layouts/BlogPostLayout.astro
title: "UniDPP now publishes a NewsML-G2 news feed"
date: 2026-12-09
description: "The UniDPP site now includes a blog section and emits a static NewsML-G2 feed at /news-data/newsml.xml for the Ribose network hub."
authors:
  - UniDPP
---

The UniDPP website now includes a `/blog/` section for project updates and announcements.

At build time, the site emits a static, machine-readable NewsML-G2 feed at `/news-data/newsml.xml` alongside per-article packages under `/news-data/articles/`.

The Ribose network hub ingests this feed at build time so articles published here can be syndicated with attribution and canonical links pointing back to `www.unidpp.org`.
