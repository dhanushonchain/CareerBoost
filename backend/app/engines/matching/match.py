from app.knowledge.load import load_knowledge, mentions_alias
from app.schemas.career import CandidateProfile, RoadmapItem, RoleMatch, ScoreComponent

WEIGHTS = {
    "technical": 0.40,
    "proficiency": 0.20,
    "experience": 0.20,
    "projects": 0.15,
    "transferable": 0.05,
}


def _weighted_coverage(
    required: dict[str, int], optional: dict[str, int], explicit: set[str], inferred: set[str]
) -> float:
    # Optional skills count toward at most 20% of coverage.
    required_total = sum(required.values()) or 1
    required_points = sum(
        weight * (1 if skill in explicit else 0.55 if skill in inferred else 0)
        for skill, weight in required.items()
    )
    optional_total = sum(optional.values()) or 1
    optional_points = sum(
        weight * (1 if skill in explicit else 0.55 if skill in inferred else 0)
        for skill, weight in optional.items()
    )
    return round(80 * required_points / required_total + 20 * optional_points / optional_total, 1)


def _context_score(items: list, required: dict[str, int]) -> float | None:
    if not items:
        return None
    aliases: dict[str, list[str]] = load_knowledge("skills")  # type: ignore[assignment]
    relevant = {
        skill
        for skill in required
        if any(mentions_alias(item.evidence, alias) for item in items for alias in aliases[skill])
    }
    return round(100 * len(relevant) / max(1, len(required)), 1)


def match_roles(profile: CandidateProfile) -> list[RoleMatch]:
    roles: list[dict] = load_knowledge("roles")  # type: ignore[assignment]
    capabilities = {cap.skill: cap for cap in profile.capabilities}
    explicit = {
        name
        for name, cap in capabilities.items()
        if cap.status == "explicit" or (cap.status == "assessed" and (cap.proficiency or 0) >= 60)
    }
    inferred = {
        name
        for name, cap in capabilities.items()
        if cap.status == "inferred" or (cap.status == "assessed" and (cap.proficiency or 0) < 60)
    }
    results: list[RoleMatch] = []
    for role in roles:
        required = role["required"]
        optional = role["optional"]
        all_skills = set(required) | set(optional)
        matched = sorted(all_skills & explicit)
        partial = sorted(all_skills & inferred)
        unknown = sorted(set(required) - explicit - inferred)
        critical = sorted(set(role["critical"]) - explicit)
        technical = _weighted_coverage(required, optional, explicit, inferred)
        assessed = [
            capabilities[skill].proficiency
            for skill in all_skills & capabilities.keys()
            if capabilities[skill].proficiency is not None
        ]
        proficiency = round(sum(assessed) / len(assessed), 1) if assessed else None
        experience = _context_score(profile.experience, required)
        projects = _context_score(profile.projects, required)
        transferable = round(100 * len(partial) / max(1, len(required)), 1) if partial else None
        values = {
            "technical": technical,
            "proficiency": proficiency,
            "experience": experience,
            "projects": projects,
            "transferable": transferable,
        }
        available_weight = sum(WEIGHTS[key] for key, value in values.items() if value is not None)
        score = round(
            sum(WEIGHTS[key] * value for key, value in values.items() if value is not None)
            / available_weight,
            1,
        )
        breakdown = {
            key: ScoreComponent(
                score=value,
                weight=WEIGHTS[key],
                reason="Evidence available"
                if value is not None
                else "Insufficient evidence; weight excluded",
            )
            for key, value in values.items()
        }
        explanation = (
            f"{len(matched)} directly supported and {len(partial)} inferred role skills. "
            f"{len(unknown)} required skills need evidence."
        )
        if critical:
            explanation += (
                " Critical requirements needing direct evidence: " + ", ".join(critical) + "."
            )
        evidence = list(dict.fromkeys(capabilities[skill].evidence for skill in matched + partial))[
            :6
        ]
        results.append(
            RoleMatch(
                id=role["id"],
                name=role["name"],
                score=score,
                breakdown=breakdown,
                matched=matched,
                inferred=partial,
                unknown=unknown,
                critical_gaps=critical,
                explanation=explanation,
                evidence=evidence,
            )
        )
    return sorted(results, key=lambda item: item.score, reverse=True)


def roadmap_for(role: RoleMatch) -> list[RoadmapItem]:
    skills = role.critical_gaps + [
        skill for skill in role.unknown if skill not in role.critical_gaps
    ]
    if not skills:
        return [
            RoadmapItem(
                skill=skill,
                priority="Validate",
                action=f"Build a small {skill} project and explain your design decisions.",
                milestone=f"Demonstrate the project and answer a practical {skill} question.",
            )
            for skill in (role.inferred + role.matched)[:3]
        ]
    return [
        RoadmapItem(
            skill=skill,
            priority="High" if skill in role.critical_gaps else "Next",
            action=(
                f"Study the fundamentals of {skill}, then apply it in a small practical project."
            ),
            milestone=f"Explain one {skill} design choice and demonstrate a working example.",
        )
        for skill in skills[:5]
    ]
