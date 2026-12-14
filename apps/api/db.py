import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, ForeignKey, CheckConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

load_dotenv(".env")
engine = create_engine("postgresql+psycopg://postgres:" + os.environ["POSTGRES_PASSWORD"] +
                       "@127.0.0.1:55432/detective", pool_pre_ping=True)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "players"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[str] = mapped_column(default="player")


class Token(Base):
    __tablename__ = "tokens"
    digest: Mapped[str] = mapped_column(primary_key=True)
    player: Mapped[int] = mapped_column(ForeignKey("players.id", ondelete="CASCADE"), index=True)
    purpose: Mapped[str]
    expires: Mapped[int] = mapped_column(index=True)


class Progress(Base):
    __tablename__ = "progress"
    player: Mapped[int] = mapped_column(ForeignKey("players.id"), primary_key=True)
    case_id: Mapped[str] = mapped_column(primary_key=True)
    completed: Mapped[int] = mapped_column(default=0)
    __table_args__ = (CheckConstraint("completed >= 0"),)


class Investigation(Base):
    __tablename__ = "investigations"
    player: Mapped[int] = mapped_column(ForeignKey("players.id",ondelete="CASCADE"), primary_key=True)
    mode: Mapped[str] = mapped_column(primary_key=True)
    completed: Mapped[int] = mapped_column(default=0)
    workspace: Mapped[str] = mapped_column(default="{}")
    submissions: Mapped[str] = mapped_column(default="[]")
    __table_args__ = (CheckConstraint("mode in ('guided','open')"),
                      CheckConstraint("completed between 0 and 10"))
