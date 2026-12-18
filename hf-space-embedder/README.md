---
title: PujaCircle E5 Embedder
emoji: 🪔
colorFrom: red
colorTo: yellow
sdk: docker
pinned: false
---

# PujaCircle `multilingual-e5-small` Embedding Service

Free Hugging Face Docker Space serving 384-d L2-normalized embeddings for `intfloat/multilingual-e5-small`.

## Endpoint
`POST /embed`
```json
{ "inputs": "query: Durga Puja in Salt Lake" }
```
Returns a 384-element JSON float array.
