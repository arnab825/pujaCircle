from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer

app = FastAPI(title="PujaCircle E5 Embedder")
model = SentenceTransformer("intfloat/multilingual-e5-small")


class EmbedRequest(BaseModel):
    inputs: str


@app.get("/health")
def health():
    return {"status": "ok", "model": "intfloat/multilingual-e5-small", "dimensions": 384}


@app.post("/embed")
def embed(req: EmbedRequest):
    text = (req.inputs or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="inputs must not be empty")
    vector = model.encode(text, normalize_embeddings=True)
    return vector.tolist()
