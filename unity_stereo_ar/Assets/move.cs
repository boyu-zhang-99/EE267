using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class move : MonoBehaviour
{
    // Start is called before the first frame update
    public float min=2f;
    public float max=3f;
    void Start()
    {
    }

    // Update is called once per frame
    void Update()
    {
        transform.position =new Vector3(transform.position.x, transform.position.y,Mathf.PingPong(Time.time,max-min)+min);
    }
}
