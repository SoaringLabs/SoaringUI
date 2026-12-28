"""Create the compact component sampler with the shared React components."""
import subprocess
from pathlib import Path

subprocess.run(['node','scripts/offline.cjs','--sampler'],cwd=Path(__file__).resolve().parents[1],check=True)
