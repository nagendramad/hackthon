package com.sentinel.memory.ui.incident

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.sentinel.memory.data.RetrofitClient
import com.sentinel.memory.repository.SentinelRepository

class IncidentViewModelFactory : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        val repository = SentinelRepository(RetrofitClient.api)
        return IncidentViewModel(repository) as T
    }
}
