---
layout: ../../layouts/BlogPostLayout.astro
date: 2026-12-09
authors:
  - UniDPP
title: "UniDPP: an open framework and reference implementation for the Digital Product Passport"
description: "UniDPP models the Digital Product Passport as a projection of an append-only event record — one identity, versioned profiles across jurisdictions and sectors, quantity-conserving transforms, graded trust with post-quantum signatures, and a full conformance regime, specified in v0.1.0 and implemented in Rust with ten operating services."
---

A product that enters commerce today carries obligations that outlive the
transaction that placed it there. A battery must report its composition and
its carbon footprint when it is placed on the market, when it is incorporated
into machinery, when it is resold, and when it reaches end of waste; a machine
must carry the documentation of its conformity through installation, service,
and decommissioning. Regulators express these obligations through the Digital
Product Passport (DPP): a structured body of data about one physical product,
which accompanies the product through its life and is readable by the parties
who must act on it. Several jurisdictions are preparing such requirements
now, and the pilots that have been seeded under the framework — European
Union machinery and battery profiles and a Japanese road traffic profile —
reflect the regulatory contexts whose passports are nearest at hand.

UniDPP is an open, international framework and reference implementation for
the Digital Product Passport, spanning the ISO/IEC, CEN, and UN standards
landscapes. It specifies the passport as a neutral core — one identity per
subject, an append-only record of events, typed relationships, and
deterministic projection — and it carries the requirements of particular
jurisdictions and sectors as registered profiles rather than as forks of the
core. The framework is published as specification version 0.1.0 under CC BY
4.0, and it is implemented: a Rust core, ten operating services, a command
line tool, a seeded live pilot registry, and a terminology dataset of 142
defined concepts.

## The passport as a projection

The framework's central decision is stated in its scope and framework
documents: the passport is not a document. A static file about a product
cannot record what happened to the product after the file was written, and
obligations such as resale, remanufacture, split of a lot, and end of waste
are precisely events. UniDPP therefore models the passport as a projection of
an append-only event record: events are added and never removed or rewritten,
and the state of a product at any point in time — the "as-of" state — is
computed by replaying the events up to that point. The specification carries
this decision as invariants, fourteen of them, of which the first states that
one identity is never re-minted for another subject and the fourth states
that the event log is append-only; the seams between the specification's
parts are likewise enumerated, twelve in total, so that implementers know
where one concern ends and the next begins.

The projection model gives the passport the property that regulatory record
keeping requires: history is retained, queries are reproducible, and a
verifier can confirm that a presented state follows from the recorded events.

## How the specification is organized

The specification states its core in invariants and its interfaces in seams,
and both are numbered, so that an implementer can point at the sentence a
design satisfies or violates. Fourteen invariants, I1 through I14, carry the
non-negotiable properties of the core: identity is never re-minted, the log
is append-only, relationships are typed, quantities are conserved through
transforms, and projection is deterministic. Twelve seams, S1 through S12,
mark the boundaries between the core and everything that varies — where a
profile attaches, where a carrier is read, where a signature is checked —
and an implementation that honors the seams can adopt a new jurisdiction's
profile, a new carrier technology, or a new signature suite without touching
the core. Legal content and the definition of individual data points are
stated as out of scope for the core: the framework carries whatever a
profile requires, and the profiles carry the requirements.

That division is what makes one framework able to span regulatory regimes.
A profile declares what its jurisdiction requires; the core guarantees what
every jurisdiction requires; and neither is permitted to grow into the
other's responsibilities, because the seams are part of the specification
itself.

## One identity, many lenses

Jurisdictions and sectors do not agree on what a passport must contain, and a
framework that encoded one jurisdiction's requirements in its core would be
unusable everywhere else. UniDPP separates the two concerns through profiles:
registered, versioned declarations that state the data points, manifest
fields, and trigger predicates of one regulatory context. Profiles are
organized on three axes — jurisdiction, sector, and characteristic — and the
framework treats a profile as a lens over the same underlying record: the
same passport, observed through the lens of one jurisdiction's regulation,
presents that jurisdiction's data points, while the record beneath remains
one record with one identity. Profiles declare capability classes, S0 through
S3, which grade how much of the framework a context requires, from a minimal
carrier-level passport to a fully served implementation.

Identity itself is treated as a mapping problem, because the same product is
already named by several identifier systems in the wild. The framework
defines how identifiers from existing schemes — GS1 identifiers, the
Component Provider Identifier, vehicle identification numbers, Handle and DOI
identifiers, and plain URIs — attach to the passport's canonical identity,
which is expressed as a `urn:unidpp:passport` value. An identifier that was
issued before the passport existed can be adopted without re-minting, and
relationships between products — R1 through R7 in the relationship algebra,
including installation of one product into another and blind edges where a
counterparty is unknown — are recorded as typed, machine-checkable
statements.

Adoption is modeled as a state, not an assumption. An identifier that has
not yet been observed on a product is dormant, and the framework defines
dormant-to-live adoption: the mapping is recorded, the passport operates
without asserting that the world already uses the identifier, and the
adoption becomes a recorded fact when it happens. The distinction matters in
supply chains that span decades, where an identifier scheme may be
introduced long after the products it will eventually name have shipped, and
where a framework that conflated "defined" with "in use" would silently
falsify the record.

## Events, transforms, and carriers

The event vocabulary covers the life of a product. Sixteen lifecycle event
classes, E0 through E15, begin with issuance and run through the stages that
regulatory programmes require, and auxiliary event classes record the
operations that change the structure of a record rather than its state: the
split of one passport into several, the combination of several into one, the
declaration of end of waste, installation into a host product, and the
disclosure of escrowed data. The event log is hash-chained, so that its
integrity is checkable, and the specification defines a state machine over
the lifecycle classes, so that an event that contradicts the recorded history
is detectable rather than silently accepted. Because the record is append-
only, an audit question is answered from the record itself: the state of a
passport as of a given date is computed by replaying the events up to that
date, and two verifiers who replay the same events obtain the same state,
which is the reproducibility that a disputed inspection requires.

Some events change what the passport is about. A lot that is divided becomes
several subjects, each of which must inherit a defined share of the original's
quantities, and quantities must be conserved across the split — the
specification defines the remainder semantics that make the conservation
checkable. A combination records its inputs, and the provenance of any
passport is therefore a directed acyclic graph that a verifier can walk, from
the passport in hand back through every split and combination that produced
it.

The framework also grades how a passport reaches its readers. Tier A is the
carrier-embedded minimum: a fixed mandatory field set carried on the product
itself in a data carrier such as a QR code, with size budgets stated in
accordance with the ISO/IEC 18004 symbol specification, so that what must fit
on a printed or etched carrier is defined and testable. Tier B adds network
served data, and Tier C adds archival retention. The tiers let a regulation
require the minimum that its enforcement can check while leaving the served
and archived tiers to richer deployments, and a passport that declares its
tier declares, in one field, what a verifier is entitled to expect from it.

## Trust

A passport's value depends on who vouches for its content, and the framework
grades that vouching explicitly. Trust markers run from unsigned content,
through signed content, to log-anchored content whose integrity rests on the
chained event log itself. Signatures follow the SIGNATIF signature framework,
and co-signatures are supported across multiple cryptographic suites —
ECDSA P-256, SM2, and the post-quantum ML-DSA families at security levels 44,
65, and 87 — so that a verifier in one regulatory environment can check a
passport signed in another without the signature scheme being a point of
failure. The graded model also makes honesty about weak passports possible: a
passport without a signature announces that fact as data instead of
pretending to a strength it does not have.

## Conformance

The specification closes with a conformance regime that names its subjects:
core implementations, profile authors, hosts that serve passports, verifiers
that check them, and devices that carry them. Conformance is exercised
through positive test suites for each capability, a set of negative fixtures
in its annex, and casing tests, so that an implementation can demonstrate not
only that it accepts correct passports but that it rejects the incorrect
ones. Because each conformance class is tied to the invariants and seams it
exercises, a claim of conformance is a statement about enumerated
requirements rather than an advertisement, and a procurement that requires
conformance knows which requirements it is requiring.

The framework is anchored in the standards it builds on, and its normative
references state them: ISO/IEC 15459 for unique identifiers, ISO
19135:2025 for registration of items, ISO 8601-1 and ISO 8601-2 for dates
and times, ISO 34000 and ISO 80000 for terminology and quantities, the
ISO/IEC data carrier specifications 18004, 16022, 18000-3, and 18000-63,
ISO/IEC 18092 and IEC 61406-1 for NFC and search-and-scan carriers, GS1
Digital Link, the W3C Verifiable Credentials model, RFC 9264 for linked data
integrity, and SIGNATIF for signatures.

## What has been implemented

The specification is carried by working software. The reference
implementation is a Rust core surrounded by ten services — registry, trust,
log, issuer, projector, gateway, archive, resolver, hub, and console — which
together expose 146 operations, and a command line tool of ten commands
drives the same stack. The gateway renders passports into the formats that
adjacent programmes consume, including UNTP verifiable credentials and EN
18222 REST representations. A live pilot registry has been seeded with
passports under the European Union machinery and battery profiles and the
Japanese road traffic profile, demonstrating the lens model across three
regulatory contexts on one record structure.

The vocabulary of the framework is itself published as data: a terminology
dataset of 142 concepts, developed through the Glossarist process and
browsable on this site, drawing on source series that include the CEN workshop
agreement CWA 18291 and the IDTA 01001 specification. The dataset is a
working vocabulary rather than a glossary of convenience: concepts such as
the active twin of a passport, the as-of state of a record, and the blind
edge of a relationship are defined once, given stable identifiers, and used
by every other document in the programme, which is what allows the
specification, the services, and the profiles to be read together without
each redefining its terms. Six technical papers accompany the framework, a
whitepaper has been published through CalConnect, and a preliminary work item
has been filed into ISO/IEC JTC 5, placing the framework's standardization on
the formal track.

## Availability

UniDPP is developed in the open under the unidpp organization. The
specification, at version 0.1.0, is published under CC BY 4.0 and rendered on
this site in full; the reference implementation, the services, and the pilot
registry are available in the organization's repositories under Apache
License 2.0 and MIT licenses; and the terminology dataset is published under
the MIT license. Registry seed sources include the UNTDED seed dataset among
the directory data with which a deployment may begin.
