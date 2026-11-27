from fastapi import FastAPI

app = FastAPI(title="reconnect")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
