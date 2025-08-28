<?php
defined('BASEPATH') or exit('No direct script access allowed');

class Daily_logins extends CI_Model
{
	private $table = 'daily_logins';

	public function __construct()
	{
		parent::__construct();
	}

	public function getDailyLogins($appId)
	{
		return $this->db->select(['login_date', 'count', 'updated_at'])
			->where('app_id', $appId)
			->order_by('login_date', 'DESC')
			->get($this->table)
			->result();
	}

	public function upsertDailyLogin($data)
	{
		$userCountCheck = $this->db->where('app_id', $data['app_id'])
			->where('login_date', $data['login_date'])
			->get($this->table)
			->row();

		if (!!!$userCountCheck) {
			$this->db->insert($this->table, $data);
		} else {
			if ($userCountCheck->count !== $data['count']) {
				$this->db->set('count', $data['count'])
					->where('app_id', $data['app_id'])
					->where('login_date', $data['login_date'])
					->update($this->table);
			}
		}

		return $this->db->affected_rows() > 0;
	}

	public function getDailyLoginsMonthly()
	{
		return $this->db->query("SELECT DATE_FORMAT(daily_logins.login_date,'%Y-%m') as myr, CONCAT(MONTHNAME(daily_logins.login_date), ' ', YEAR(login_date)) AS monthyear, applications.app_name as app_name, SUM(daily_logins.count) AS count, MAX(daily_logins.updated_at) as last_update FROM daily_logins INNER JOIN applications ON daily_logins.app_id = applications.id GROUP BY app_name, myr, monthyear ORDER BY myr")->result();
	}
}
