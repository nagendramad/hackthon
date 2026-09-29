package com.sentinel.memory.ui.incident

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentinel.memory.model.AgentAnalysisResponse
import com.sentinel.memory.repository.SentinelRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class IncidentViewModel(private val repository: SentinelRepository) : ViewModel() {
    private val _analysis = MutableStateFlow<AgentAnalysisResponse?>(null)
    val analysis: StateFlow<AgentAnalysisResponse?> = _analysis

    fun analyze(incidentId: String) {
        viewModelScope.launch {
            try {
                _analysis.value = repository.analyzeIncident(incidentId)
            } catch (e: Exception) {
                _analysis.value = null
            }
        }
    }
}
