package com.sentinel.memory.data

import com.sentinel.memory.model.*
import retrofit2.http.*

interface SentinelApi {
    @GET("incidents")
    suspend fun getIncidents(): List<Incident>

    @GET("incidents/{incident_id}")
    suspend fun getIncident(@Path("incident_id") incidentId: String): Incident

    @POST("incidents")
    suspend fun createIncident(@Body incident: Incident): Incident

    @POST("agent/analyze")
    suspend fun analyzeIncident(@Body request: Map<String, String>): AgentAnalysisResponse

    @POST("agent/chat")
    suspend fun chat(@Body request: ChatRequest): ChatResponse

    @GET("incidents/{incident_id}/memory")
    suspend fun getMemory(@Path("incident_id") incidentId: String): MemoryResponse

    @POST("memory/reflect")
    suspend fun reflect(@Body request: Map<String, String>): Map<String, String>

    @GET("memory/visualization")
    suspend fun getVisualization(): MemoryVisualization
}

data class MemoryResponse(
    val memories: List<SimilarIncident> = emptyList(),
    val total: Int = 0
)
