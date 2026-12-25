/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, If, vec2, floor, float, Loop, mod, add, mul, pow, min, length, max, sqrt, sub, abs, vec4, step, mix, clamp, struct, vec3, smoothstep, dot } from 'three/tsl';
import { uRt_l, uRn_l, uTm, uO } from '../dane.js';
import { h2, vn } from './szum.js';
import { gtN, gjK } from './geotermia.js';


/* kamienie w bystrzach: komorki 3,1 m */

export const kam = /*@__PURE__*/ Fn( ( [ p, tb, w ] ) => {

	If( tb.lessThan( .22 ).or( w.lessThan( .9 ) ), () => {

		return 0.;

	} );

	const c = vec2( floor( p.div( 3.1 ) ) ).toVar();
	const o = float( 0. ).toVar();

	Loop( { start: 0, end: 3, name: 'j' }, ( { j } ) => {

		Loop( 3, ( { i } ) => {

			const e = vec2( mod( c.add( vec2( float( i ).sub( 1. ), float( j ).sub( 1. ) ) ), 1024. ) ).toVar();
			const k = float( h2( e.add( 5. ) ) ).toVar();

			If( k.lessThan( add( .08, mul( .40, tb ) ) ), () => {

				const q = vec2( c.add( vec2( float( i ).sub( 1. ), float( j ).sub( 1. ) ) ).add( .2 ).add( mul( .6, vec2( h2( e.add( 1. ) ), h2( e.add( 9. ) ) ) ) ).mul( 3.1 ) ).toVar();
				const r = float( add( .24, mul( .62, pow( h2( e.mul( 1.9 ).add( 7. ) ), 1.6 ) ) ).mul( min( 1., add( .35, w.mul( .16 ) ) ) ) ).toVar();
				const d = vec2( p.sub( q ) ).toVar();
				const x = float( length( d.mul( vec2( 1., 1.18 ) ) ).div( r.mul( add( .82, mul( .40, vn( p.mul( 1.6 ).add( k.mul( 9. ) ) ) ) ) ) ) ).toVar();

				If( x.lessThan( 1. ), () => {

					o.assign( max( o, r.mul( 1.5 ).mul( sqrt( sub( 1., x.mul( x ) ) ) ).mul( add( .8, mul( .3, vn( p.mul( 3.1 ) ) ) ) ) ) );

				} );

			} );

		} );

	} );

	return o;

}, { p: 'vec2', tb: 'float', w: 'float', return: 'float' } );

/* koryto jednej rzeki: d = odleglosc od nurtu, s = polozenie wzdluz; z = teren bez koryta */

export const rvK = /*@__PURE__*/ Fn( ( [ p, d, s, z ] ) => {

	const a = float( abs( d ) ).toVar();

	If( a.greaterThan( 60. ), () => {

		return z;

	} );

	const t = vec4( uRt_l( vec2( s, 0. ), 0. ) ).toVar();

	If( z.lessThan( t.x.sub( 12. ) ), () => {

		t.assign( uRt_l( vec2( s.add( 12. ), 0. ), 0. ) );

	} );

	If( z.greaterThan( t.x.add( 14. ) ).or( z.lessThan( t.x.sub( 12. ) ) ), () => {

		return z;

	} );

	const w = float( t.y.mul( add( 1., mul( .20, vn( p.div( 3.3 ) ).sub( .5 ) ) ).add( mul( .12, vn( p.div( 11. ) ).sub( .5 ) ).mul( step( 2., t.y ) ) ) ) ).toVar();
	const B = float( add( 1.6, mul( 1.1, t.y ).mul( sub( 1., mul( .88, step( t.z, - 1.5 ) ) ) ) ) ).toVar();

	If( a.greaterThan( w.add( B ) ), () => {

		return z;

	} );

	const h = float( 0. ).toVar();

	If( a.lessThan( w ), () => {

		const q = float( a.div( max( w, .01 ) ) ).toVar();
		h.assign( t.x.sub( t.w.mul( sub( 1., mix( q.mul( q ).mul( q ), q.mul( q ), clamp( t.z.negate().mul( 1.6 ), 0., 1. ) ) ) ) ).add( vn( p.div( .9 ) ).sub( .5 ).mul( .15 ) ).add( vn( p.div( .31 ) ).sub( .5 ).mul( .06 ) ).add( kam( p, t.z, w ) ) );

	} ).Else( () => {

		const k = float( a.sub( w ).div( B ) ).toVar();
		h.assign( mix( t.x.add( .03 ), max( z, t.x.add( .35 ) ), k.mul( k ).mul( sub( 3., mul( 2., k ) ) ) ).add( sub( 1., k ).mul( min( k.mul( B ).mul( .09 ), .7 ) ) ).add( sub( 1., k ).mul( k ).mul( 2.6 ).mul( max( vn( p.div( 1.7 ) ).sub( .5 ), - .05 ) ).mul( min( 1., add( .3, t.y.mul( .2 ) ) ) ) ).add( sub( 1., k ).mul( max( vn( p.div( .42 ) ).sub( .5 ), - .2 ) ).mul( .11 ) ) );

	} );

	return h;

}, { p: 'vec2', d: 'float', s: 'float', z: 'float', return: 'float' } );

export const rvH = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const n = vec4( uRn_l( p, 0. ) ).toVar();
	const o = float( rvK( p, n.z, n.w, z ) ).toVar();
	o.assign( rvK( p, n.x, n.y, o ) );
	const g = vec2( gtN( p ) ).toVar();

	If( g.y.greaterThan( 0. ), () => {

		o.assign( rvK( p, g.x, g.y, o ) );

	} );

	return o;

}, { p: 'vec2', z: 'float', return: 'float' } );

/* najblizsza rzeka: odleglosc od brzegu (ujemna w wodzie), pol szerokosci, burzliwosc, poziom */

export const rvB = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const n = vec4( uRn_l( p, 0. ) ).toVar();
	const o = vec4( 99., 0., 0., - 1e4 ).toVar();

	If( abs( n.z ).lessThan( 60. ), () => {

		const t = vec4( uRt_l( vec2( n.w, 0. ), 0. ) ).toVar();
		o.assign( vec4( abs( n.z ).sub( t.y ), t.y, t.z, t.x ) );

	} );

	If( abs( n.x ).lessThan( 60. ), () => {

		const t = vec4( uRt_l( vec2( n.y, 0. ), 0. ) ).toVar();

		If( abs( n.x ).sub( t.y ).lessThan( o.x ), () => {

			o.assign( vec4( abs( n.x ).sub( t.y ), t.y, t.z, t.x ) );

		} );

	} );

	const g = vec2( gtN( p ) ).toVar();

	If( g.y.greaterThan( 0. ), () => {

		const t = vec4( uRt_l( vec2( g.y, 0. ), 0. ) ).toVar();

		If( g.x.sub( t.y ).lessThan( o.x ), () => {

			o.assign( vec4( g.x.sub( t.y ), t.y, t.z, t.x ) );

		} );

	} );

	return o;

}, { p: 'vec2', return: 'vec4' } );

export const Rw = struct( {
	P: 'vec3',
	L: 'float',
	rel: 'vec3'
}, 'Rw' );

export const rzekV = /*@__PURE__*/ Fn( ( [ p, a, l ] ) => {

	const t = vec4( uRt_l( vec2( a.y, 0. ), 0. ) ).toVar();
	const P_ = vec3( p ).toVar();
	const e = float( sub( 1., a.w ) ).toVar();
	const k = float( smoothstep( 0., .5, sub( 1., abs( a.x ).div( max( a.z, .1 ) ) ) ) ).toVar();
	P_.z.addAssign( e.mul( k ).mul( max( t.z, 0. ) ).mul( min( t.y, 3. ) ).mul( .11 ).mul( vn( vec2( a.y.mul( .9 ).sub( uTm.mul( 2.6 ) ), a.x.mul( 1.1 ) ) ).sub( .5 ).mul( 1.6 ).add( vn( vec2( a.y.mul( 2.3 ).sub( uTm.mul( 3.6 ) ), a.x.mul( 2.7 ) ) ).sub( .5 ).mul( .8 ) ).add( vn( p.xy.mul( .8 ) ).sub( .5 ).mul( 1.3 ) ) ) );
	P_.z.addAssign( gjK( p.xy ) );

	If( a.w.greaterThan( .5 ), () => {

		P_.xy.addAssign( vec2( vn( vec2( l.mul( .35 ).sub( uTm.mul( 2.1 ) ), a.x.mul( .8 ) ) ), vn( vec2( l.mul( .31 ).sub( uTm.mul( 2.3 ) ), a.x.mul( .7 ).add( 7. ) ) ) ).sub( .5 ).mul( min( l.mul( .05 ), 1.1 ) ) );

	} );

	const q = vec2( P_.xy.sub( uO.xy ) ).toVar();
	const r_ = Rw().toVar();
	r_.get( 'P' ).assign( P_ );
	r_.get( 'L' ).assign( length( P_.sub( uO ) ) );
	r_.get( 'rel' ).assign( vec3( q, P_.z.sub( dot( q, q ).div( 12742000. ) ).sub( uO.z ) ) );

	return r_;

}, { p: 'vec3', a: 'vec4', l: 'float', return: 'Rw' } );
