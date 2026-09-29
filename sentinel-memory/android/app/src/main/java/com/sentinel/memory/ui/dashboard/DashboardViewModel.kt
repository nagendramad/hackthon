package com.sentinel.memory.ui.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.sentinel.memory.model.Incident
import com.sentinel.memory.repository.SentinelRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

class DashboardViewModel(private val repository: SentinelRepository) : ViewModel() {
    private val _incidents = MutableStateFlow<List<Incident>>(emptyList())
    val incidents: StateFlow<List<Incident>> = _incidents

    init {
        loadIncidents()
    }

    fun loadIncidents() {
        viewModelScope.launch {
            try {
                _incidents.value = repository.getIncidents()
            } catch (e: Exception) {
                _incidents.value = emptyList()
            }
        }
    }
}
