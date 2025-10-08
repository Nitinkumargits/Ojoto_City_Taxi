import os

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "super-secret")
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "sqlite:///ojoto_city_taxi.db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "jwt-secret")

    # 🚀 Add these lines
    JWT_TOKEN_LOCATION = ["headers"]   # only accept tokens in headers
    JWT_HEADER_TYPE = "Bearer"         # expect "Authorization: Bearer <token>"

    BASE_FARE = int(os.getenv("BASE_FARE", 200))
    RATE_PER_KM = int(os.getenv("RATE_PER_KM", 500))




