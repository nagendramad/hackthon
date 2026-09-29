package com.sentinel.memory.repository

import com.sentinel.memory.data.SentinelApi
import com.sentinel.memory.data.MemoryResponse
import com.sentinel.memory.model.*

class SentinelRepository(private val api: SentinelApi) {
    suspend fun getIncidents(): List<Incident> = api.getIncidents()
    suspend fun getIncident(incidentId: String): Incident = api.getIncident(incidentId)
    suspend fun createIncident(incident: Incident): Incident = api.createIncident(incident)
    suspend fun analyzeIncident(incidentId: String): AgentAnalysisResponse =
        api.analyzeIncident(mapOf("incident_id" to incidentId))

    suspend fun chat(message: String, incidentId: String? = null): ChatResponse =
        api.chat(ChatRequest(message = message, incident_id = incidentId))

    suspend fun getMemory(incidentId: String): MemoryResponse = api.getMemory(incidentId)
    suspend fun reflect(query: String): Map<String, String> = api.reflect(mapOf("query" to query))
    suspend fun getVisualization(): MemoryVisualization = api.getVisualization()
}
