import api from './api';

export interface MLModel {
  id: number;
  project_id: number;
  dataset_id: number;
  name: string;
  target_column: string;
  task_type: string;
  algorithm: string;
  metrics: Record<string, number> | null;
  feature_importance: Record<string, number> | null;
  status: string;
  created_at: string;
}

export const modelsApi = {
  trainModel: async (datasetId: number, targetColumn: string): Promise<MLModel> => {
    const response = await api.post(`/datasets/${datasetId}/train`, {
      target_column: targetColumn
    });
    return response.data;
  },

  getProjectModels: async (projectId: number): Promise<MLModel[]> => {
    const response = await api.get(`/projects/${projectId}/models`);
    return response.data;
  },

  deleteModel: async (id: number): Promise<void> => {
    await api.delete(`/models/${id}`);
  },

  downloadModel: async (id: number): Promise<Blob> => {
    const response = await api.get(`/models/${id}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  predict: async (id: number, data: Record<string, any>): Promise<any> => {
    const response = await api.post(`/models/${id}/predict`, { features: data });
    return response.data.prediction;
  }
};
