from __future__ import annotations
import argparse
import tarfile
from pathlib import Path


def is_inside(root: Path, target: Path) -> bool:
    try:
        target.relative_to(root)
        return True
    except ValueError:
        return False


def extract(archive: Path, destination: Path) -> None:
    destination = destination.resolve()
    destination.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive, mode='r:bz2') as bundle:
        members = bundle.getmembers()
        for member in members:
            if not (member.isfile() or member.isdir()):
                raise ValueError(f'Archive contains unsupported member type: {member.name}')
            target = (destination / member.name).resolve()
            if not is_inside(destination, target) and target != destination:
                raise ValueError(f'Archive path escapes destination: {member.name}')
        bundle.extractall(destination, members=members, filter='data')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('archive', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    extract(args.archive, args.destination)
    print(f'Extracted verified archive to {args.destination.resolve()}')
