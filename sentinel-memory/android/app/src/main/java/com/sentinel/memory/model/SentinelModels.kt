package com.sentinel.memory.model

data class Incident(
    val id: String = "",
    val title: String = "",
    val description: String = "",
    val severity: String = "",
    val attack_type: String? = null,
    val asset: String? = null,
    val user: String? = null,
    val indicators: List<String> = emptyList(),
    val status: String = "OPEN",
    val timestamp: String? = null
)

data class Recommendation(
    val action: String = "",
    val priority: Int = 0,
    val reason: String = "",
    val historical_evidence: List<String> = emptyList(),
    val confidence: Double = 0.0
)

data class AgentAnalysisResponse(
    val incident_id: String = "",
    val risk: String = "",
    val attack_type: String? = null,
    val entities: List<String> = emptyList(),
    val indicators: List<String> = emptyList(),
    val similar_incidents: List<SimilarIncident> = emptyList(),
    val recommendations: List<Recommendation> = emptyList(),
    val reasoning: String = ""
)

data class SimilarIncident(
    val id: String = "",
    val content: String? = null,
    val relevance_score: Double? = null
)

data class ChatRequest(
    val message: String = "",
    val incident_id: String? = null
)

data class ChatResponse(
    val response: String = "",
    val sources: List<String> = emptyList()
)

data class MemoryVisualization(
    val incidents: List<Incident> = emptyList(),
    val lessons: List<Lesson> = emptyList(),
    val successes: List<Outcome> = emptyList(),
    val failures: List<Outcome> = emptyList(),
    val timeline: List<TimelineItem> = emptyList(),
    val stats: MemoryStats = MemoryStats()
)

data class Lesson(
    val incident_id: String = "",
    val lesson: String = "",
    val attack_type: String? = null
)

data class Outcome(
    val incident_id: String = "",
    val action: String = "",
    val outcome: String = ""
)

data class TimelineItem(
    val date: String? = null,
    val incident_id: String = "",
    val title: String = "",
    val severity: String = "",
    val status: String = ""
)

data class MemoryStats(
    val total_incidents: Int = 0,
    val lessons_count: Int = 0,
    val successes_count: Int = 0,
    val failures_count: Int = 0
)
