<?php
defined('BASEPATH') or exit('No direct script access allowed');

class Applications extends CI_Model
{
	public function __construct()
	{
		parent::__construct();
	}

	public function upsertApplication($appData, $id = null)
	{
		if ($id !== null) {
			$this->db->set($appData)->where('id', $id)->update('applications');
		} else {
			$this->db->insert('applications', $appData);
		}

		return $this->db->affected_rows() > 0;
	}

	public function getApplications()
	{
		$result = $this->db->order_by('category ASC, app_name ASC')
			->get('applications')
			->result();

		return $result;
	}

	public function getApplicationsList()
	{
		$result = $this->db->select(['id', 'category', 'app_name', 'stands_for', 'description'])
			->order_by('category ASC, app_name ASC')
			->get('applications')
			->result();

		$applications = [];

		foreach ($result as $row) {
			if (!array_key_exists($row->category, $applications)) {
				$applications[$row->category] = [];
			}
			$applications[$row->category][] = [
				'name' => $row->app_name,
				'stands_for' => $row->stands_for,
				'desc' => strlen($row->description) > 100 ? substr($row->description, 0, 100) . "..." : $row->description,
			];
		}

		return $applications;
	}

	public function getApplication($category = null, $app_name = null)
	{
		if (!$app_name) {
			return false;
		}

		if ($category) {
			$this->db->where(['category' => $category]);
		}

		return $this->db->where(['app_name' => $app_name])
			->get('applications')
			->row();
	}

	public function getAppCount()
	{
		return $this->db->get('applications')->num_rows();
	}
}
