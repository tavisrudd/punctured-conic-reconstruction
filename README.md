# Reconstructing a Conic from Two Punctured Cubes

[![DOI](https://img.shields.io/badge/DOI-10.5281%2Fzenodo.25141307-blue.svg)](https://doi.org/10.5281/zenodo.25141307) · First public deposit 2026-12-13 ([10.5281/zenodo.25141308](https://doi.org/10.5281/zenodo.25141308))

Tavis Rudd · Working notes · December 2026

[Read the paper (PDF)](https://tavisrudd.github.io/punctured-conic-reconstruction/main.pdf) · [Source](main.tex) · [Build](#build)

We prove that $2d+1$ prescribed concurrences of chords determine a labelled
arc of $q-1$ points in the projective plane over any field $K$, where
$q=2^d\ge8$. The projective classes correspond to the embeddings of
$\mathbb F_q$ into $K$, each giving a conic with two points omitted.
Two punctured binary cubes give additive coordinates whose compatibility
under inversion forces the conic.
After arbitrary erasures leaving at least $7q/8$ labels, a linear number
of chord tests still suffices if chosen after the erasures.

## The seven-point case

Label the points by the seven nonzero binary triples. Flipping one bit
gives three pairs and leaves one point unpaired. Draw the three chords
and ask that they pass through a common point. That is one block.

Test all three bits. Read the triples in a binary basis of 𝔽₈, invert
the labels and test all three bits again. One more block in the original
labelling flips the first two bits together. These seven blocks use 21
chord occurrences. There are exactly three labelled projective classes
if the field contains 𝔽₈, and none otherwise.

## Build

With GNU Make and Nix flakes enabled, run `make check` to rebuild
the PDF in an empty directory and compare it byte for byte with
`main.pdf`. Use `make update` to regenerate it after changing the source.

## AI assistance

This project was developed with extensive assistance from OpenAI Codex and
Anthropic Claude. Under the author's direction, the systems assisted with
proof exploration, literature research, exact computation, verification,
and manuscript drafting and revision. The author checked the resulting
arguments, computations, code, and cited sources, reviewed and edited all
AI-assisted material, and assumes responsibility for all content.

## Citation

Tavis Rudd, *Reconstructing a Conic from Two Punctured Cubes*, working notes, December 2026.

## License

Creative Commons Attribution 4.0 International. [License text](LICENSE)
