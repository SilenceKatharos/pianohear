"""Hears which piano keys are being played: sound in, notes out."""

from .detector import Detector, Note, detect

__all__ = ["Detector", "Note", "detect"]
